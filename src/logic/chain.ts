import type { Verdict } from "../engine/score";
import type { Level, Sound, Trial } from "./types";

/**
 * Practice rules, adapted from Speech Motor Chaining as used in the ChainingAI trial
 * (Benway & Preston, 2024): blocks of four, three correct to move up.
 */
export const BLOCK = 4;
/** Attempts allowed while waiting for four decided trials, so a noisy room cannot trap a child. */
export const MAX_ATTEMPTS = 7;
/** Reviews suggest 50-100 productions per session. We stop inside that range. */
export const DAILY_TRIALS = 80;
export const DAILY_MINUTES = 15;

export type Move = "up" | "stay" | "down";

export const isBlockDone = (verdicts: Verdict[]): boolean =>
  verdicts.filter((v) => v !== "close").length >= BLOCK || verdicts.length >= MAX_ATTEMPTS;

/** Undecided trials are ignored. With fewer than three decisions there is no basis for moving. */
export function moveAfter(verdicts: Verdict[]): Move {
  const decided = verdicts.filter((v) => v !== "close");
  if (decided.length < 3) return "stay";
  const right = decided.filter((v) => v === "yes").length / decided.length;
  return right >= 0.75 ? "up" : right <= 0.25 ? "down" : "stay";
}

export const applyMove = (level: Level, move: Move): Level =>
  Math.min(4, Math.max(0, level + (move === "up" ? 1 : move === "down" ? -1 : 0))) as Level;

/**
 * Whether this trial shows feedback. Always while a sound is new, then less often, so the child
 * learns to hear it rather than lean on the app.
 */
export function showsFeedback(level: Level, indexInBlock: number): boolean {
  if (level <= 1) return true;
  if (level === 2) return indexInBlock % 4 !== 2;
  return indexInBlock % 2 === 0;
}

/** From words up, the child judges first. Self-monitoring is what carries over to real talk. */
export const asksSelfRating = (level: Level): boolean => level >= 2;

/**
 * What to say this round. Whatever has waited longest comes first, so no two days open with the same words. One word
 * that didn't come out last time gets another go, second in line, so a round never starts with a hard one.
 */
export function deal<T extends { text: string }>(items: T[], trials: Trial[], sound: Sound, level: Level): T[] {
  const last = new Map<string, Trial>();
  for (const t of trials) if (t.sound === sound && t.level === level && t.verdict !== "close") last.set(t.text, t);
  const when = (x: T) => last.get(x.text)?.t ?? 0;
  const fresh = [...items].sort((a, b) => when(a) - when(b));
  const again = fresh.find((x) => last.get(x.text)?.verdict === "not-yet");
  if (!again || fresh.length <= BLOCK || fresh.indexOf(again) < BLOCK) return fresh;
  const rest = fresh.filter((x) => x !== again);
  return [rest[0], again, ...rest.slice(1)];
}

const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0);

export const trialsToday = (trials: Trial[], now: number): Trial[] =>
  trials.filter((t) => startOfDay(t.t) === startOfDay(now));

/** Minutes of practice, counting gaps under two minutes as practice time. */
export function activeMinutes(trials: Trial[]): number {
  const times = trials.map((t) => t.t).sort((a, b) => a - b);
  let ms = times.length ? 10_000 : 0;
  for (let i = 1; i < times.length; i++) {
    const gap = times[i] - times[i - 1];
    ms += gap < 120_000 ? gap : 10_000;
  }
  return ms / 60_000;
}

export function doneForToday(trials: Trial[], now: number): boolean {
  const today = trialsToday(trials, now);
  return today.length >= DAILY_TRIALS || activeMinutes(today) >= DAILY_MINUTES;
}

/** How far apart two recordings must be before hearing them side by side means anything. */
const APART = 5 * 86_400_000;
/** The first and latest recording of one word, whichever word has been said over the longest stretch. Never picked by score. */
export function thenAndNow(trials: Trial[]): [Trial, Trial] | null {
  const spans = new Map<string, [Trial, Trial]>();
  for (const t of trials) if (t.hasClip) spans.set(t.text, [spans.get(t.text)?.[0] ?? t, t]);
  const gap = ([a, b]: [Trial, Trial]) => b.t - a.t;
  const best = [...spans.values()].sort((a, b) => gap(b) - gap(a) || b[1].t - a[1].t)[0];
  return best && gap(best) >= APART ? best : null;
}

export interface Accuracy {
  right: number;
  decided: number;
  /** Null below eight decided trials: a percentage of three tries means nothing. */
  percent: number | null;
}

export function accuracy(trials: Trial[]): Accuracy {
  const decided = trials.filter((t) => t.verdict !== "close");
  const right = decided.filter((t) => t.verdict === "yes").length;
  return { right, decided: decided.length, percent: decided.length >= 8 ? Math.round((right / decided.length) * 100) : null };
}

/** How often the engine and the therapist gave the same answer, on trials both judged. */
export function agreement(trials: Trial[]): { same: number; total: number } {
  const both = trials.filter((t) => t.therapist && t.engine && t.engine.verdict !== "close");
  return { same: both.filter((t) => t.engine!.verdict === t.therapist).length, total: both.length };
}

export interface DayPoint {
  day: number;
  percent: number;
  decided: number;
  /** The level most of that day's tries were at. */
  level: Level;
}

const usualLevel = (ts: Trial[]): Level => {
  const n = [0, 0, 0, 0, 0];
  for (const t of ts) n[t.level]++;
  return n.indexOf(Math.max(...n)) as Level;
};

export function byDay(trials: Trial[]): DayPoint[] {
  const days = new Map<number, Trial[]>();
  for (const t of trials) {
    const d = startOfDay(t.t);
    days.set(d, [...(days.get(d) ?? []), t]);
  }
  return [...days]
    .sort((a, b) => a[0] - b[0])
    .map(([day, ts]) => {
      // Tries at another level that day would make a step up look like a bad day.
      const level = usualLevel(ts);
      return { day, level, ...accuracy(ts.filter((t) => t.level === level)) };
    })
    .filter((d) => d.percent !== null)
    .map(({ day, percent, decided, level }) => ({ day, percent: percent!, decided, level }));
}
