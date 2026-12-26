/**
 * How a therapist and a family pass things to each other without an account, and without us holding any of it.
 * Everything travels inside the link, after the #. Browsers never send that part to a server.
 * No nickname and no recordings are ever put in.
 */
import { z } from "zod";
import { byDay } from "./chain";
import { hasOneTarget } from "./content";
import { SOUNDS } from "./sounds";
import { isScored, type AppState, type Item, type Level, type Sound } from "./types";
import { weeklyStats } from "./summaries";
import type { Stats } from "./api";

const SoundId = z.enum(SOUNDS);
const LevelId = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3), z.literal(4)]);
const Id = z.string().regex(/^[a-z0-9]{6,16}$/);
const Percent = z.number().int().min(0).max(100);

export const HomeworkSchema = z.object({
  v: z.literal(1),
  /** A random label that lets a report find its way back to the right child. It means nothing to anyone else. */
  id: Id,
  t: z.number().int(),
  sounds: z.array(z.object({ s: SoundId, l: LevelId, w: z.array(z.string().min(1).max(60)).max(16) })).min(1).max(3),
  /** Rounds of each sound a day, and days a week. */
  rounds: z.number().int().min(1).max(8),
  days: z.number().int().min(1).max(7),
  /** Keep the child at this level until the therapist moves them. */
  hold: z.boolean(),
  note: z.string().max(160),
});
export type Homework = z.infer<typeof HomeworkSchema>;

export const ReportSchema = z.object({
  v: z.literal(1),
  id: Id,
  t: z.number().int(),
  days: z.number().int().min(0).max(7),
  minutes: z.number().int().min(0).max(2000),
  talks: z.number().int().min(0).max(500),
  sounds: z.array(z.object({
    s: SoundId, l: LevelId,
    /** Tries this week, then tries, decided and percent at the current level, then last week's percent. */
    w: z.number().int().min(0), n: z.number().int().min(0), d: z.number().int().min(0), p: Percent.nullable(), q: Percent.nullable(),
    self: Percent.nullable(),
    /** Practice days: day number, percent, tries, level. */
    pts: z.array(z.tuple([z.number().int(), Percent, z.number().int().min(0), LevelId])).max(14),
    /** Guess Game, last four weeks: heard right, out of. */
    g: z.tuple([z.number().int().min(0), z.number().int().min(0)]),
  })).max(6),
});
export type Report = z.infer<typeof ReportSchema>;

export const newCode = (): string => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");

const toUrl = (value: unknown): string => {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
};
const fromUrl = (code: string): unknown => {
  const text = atob(code.replaceAll("-", "+").replaceAll("_", "/"));
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(text, (c) => c.charCodeAt(0))));
};

/** Longest link we accept. Far above any real one, and small enough to refuse junk before reading it. */
const LIMIT = 8000;
function open<T>(schema: z.ZodType<T>, code: string): T | null {
  if (code.length > LIMIT) return null;
  try {
    return schema.safeParse(fromUrl(code)).data ?? null;
  } catch {
    return null;
  }
}

export const homeworkLink = (h: Homework, origin: string) => `${origin}/#homework=${toUrl(h)}`;
export const reportLink = (r: Report, origin: string) => `${origin}/#report=${toUrl(r)}`;
export const readHomework = (code: string) => open(HomeworkSchema, code);
export const readReport = (code: string) => open(ReportSchema, code);
/** Accept a whole pasted message with a link somewhere in it. */
export const findReport = (text: string): Report | null => {
  const code = text.match(/#?report=([\w-]+)/)?.[1];
  return code ? readReport(code) : null;
};
/** Gives back the code itself, ready to open. */
export const findHomework = (text: string): string | null => {
  const code = text.match(/#?homework=([\w-]+)/)?.[1];
  return code && readHomework(code) ? code : null;
};

/** Splits what a therapist typed, and says which words can't be used and why. */
export function sortWords(sound: Sound, text: string): { good: string[]; bad: { text: string; why: string }[] } {
  const all = [...new Set(text.split(/[,\n]/).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean))];
  const good: string[] = [];
  const bad: { text: string; why: string }[] = [];
  for (const w of all) {
    if (w.length > 60) bad.push({ text: `${w.slice(0, 20)}…`, why: "too long" });
    else if (good.length >= 16) bad.push({ text: w, why: "16 is the most at once" });
    else if (hasOneTarget(sound, w)) good.push(w);
    else bad.push({ text: w, why: isScored(sound) ? "needs the sound exactly once, with nothing Tui could mix it up with" : "doesn't seem to have the sound" });
  }
  return { good, bad };
}

/** Which practice level a written item belongs to. */
const levelOf = (text: string): Level => {
  const n = text.split(" ").length;
  return n === 1 ? 2 : /[.!?]$/.test(text) || n > 4 ? 4 : 3;
};

/** What changes on the family's side once a grown-up accepts an assignment. */
export function applyHomework(s: AppState, h: Homework): Partial<AppState> {
  const packs: AppState["packs"] = s.packs.filter((p) => !p.homework);
  for (const x of h.sounds)
    for (const level of [2, 3, 4] as const) {
      const items: Item[] = x.w.filter((w) => levelOf(w) === level).map((text) => ({ text }));
      if (items.length) packs.push({ sound: x.s, level, items, homework: true });
    }
  return {
    homework: h, packs, therapistMessage: h.note, skippedCheck: true,
    child: s.child && { ...s.child, hasTherapist: true, sounds: h.sounds.map((x) => x.s) },
    levels: { ...s.levels, ...Object.fromEntries(h.sounds.map((x) => [x.s, x.l])) },
  };
}

const DAY = 86_400_000;
const FOUR_WEEKS = 28 * DAY;
/** A calendar day as one number, the same day for the family and the therapist even in different time zones. */
export const dayNumber = (localMidnight: number) => {
  const d = new Date(localMidnight);
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY;
};
const localMidnight = (n: number) => {
  const d = new Date(n * DAY);
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()).getTime();
};

export function guessScore(guesses: AppState["guesses"], sound: Sound, now: number): [number, number] {
  const mine = guesses.filter((g) => g.sound === sound && g.t > now - FOUR_WEEKS);
  return [mine.reduce((n, g) => n + g.right, 0), mine.reduce((n, g) => n + g.total, 0)];
}

/** Numbers only. Shown to the parent before it is shared. */
export function makeReport(s: AppState, id: string, now: number): Report {
  const stats = weeklyStats(s, now);
  return {
    v: 1, id, t: now, days: stats.days, minutes: stats.minutes, talks: stats.talks,
    sounds: stats.sounds.slice(0, 6).map((x) => ({
      s: x.sound, l: s.levels[x.sound], w: x.weekTries, n: x.tries, d: x.decided, p: x.percent, q: x.previousPercent, self: x.selfAgreement,
      pts: byDay(s.trials.filter((t) => t.sound === x.sound)).slice(-14).map((p) => [dayNumber(p.day), p.percent, p.decided, p.level] as [number, number, number, Level]),
      g: guessScore(s.guesses, x.sound, now),
    })),
  };
}

/** The same shape the caseload and the note writer already use. */
export const statsFrom = (r: Report, age: number, names: readonly string[]): Stats => ({
  age, days: r.days, minutes: r.minutes, talks: r.talks, engineAgreement: { same: 0, total: 0 },
  sounds: r.sounds.map((x) => ({ sound: x.s, level: names[x.l], weekTries: x.w, tries: x.n, decided: x.d, percent: x.p, previousPercent: x.q, selfAgreement: x.self })),
});
export const pointsFrom = (pts: Report["sounds"][number]["pts"]) => pts.map(([day, percent, decided, level]) => ({ day: localMidnight(day), percent, decided, level }));
