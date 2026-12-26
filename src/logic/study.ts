/**
 * The question that matters most: does Tui hear what a therapist hears? Two therapists judge the same real recordings
 * without seeing Tui's answer or each other's, and Tui is compared with them the way they compare with each other.
 */
import { z } from "zod";
import type { Verdict, VoiceProfile } from "../engine/score";
import { SOUNDS } from "./sounds";
import type { AppState, Sound } from "./types";

const VerdictId = z.enum(["yes", "close", "not-yet"]);
export const ClipSchema = z.object({
  id: z.string().regex(/^[\w-]{1,64}$/), child: z.string().regex(/^[a-z0-9]{4,16}$/), sound: z.enum(SOUNDS), level: z.number().int().min(0).max(4), text: z.string().max(80),
  tui: VerdictId, score: z.number(), rate: z.number().min(8000).max(192_000), audio: z.base64(),
});
export type StudyClip = z.infer<typeof ClipSchema>;

/** One child's recordings, for therapists to judge. A random code stands in for the child. */
export const StudySchema = z.object({
  kind: z.literal("study"), t: z.number(), child: z.string(), age: z.number(),
  /** Kept so a later version of the scoring can be tried on the same recordings. */
  voice: z.looseObject({ refF3: z.number(), shCentroid: z.number().nullable() }).nullable(),
  clips: z.array(ClipSchema).max(2000),
});
export type Study = Omit<z.infer<typeof StudySchema>, "voice"> & { voice: VoiceProfile | null };

/** Half the size of what is stored, and more detail than any microphone here gives. */
export function pack(samples: Float32Array): string {
  const bytes = new DataView(new ArrayBuffer(samples.length * 2));
  samples.forEach((v, i) => bytes.setInt16(i * 2, Math.round(Math.max(-1, Math.min(1, v)) * 32767), true));
  let s = "";
  for (let i = 0; i < bytes.byteLength; i += 8192) s += String.fromCharCode(...new Uint8Array(bytes.buffer, i, Math.min(8192, bytes.byteLength - i)));
  return btoa(s);
}
export function unpack(audio: string): Float32Array {
  const text = atob(audio);
  return Float32Array.from({ length: text.length >> 1 }, (_, i) => (((text.charCodeAt(i * 2) | (text.charCodeAt(i * 2 + 1) << 8)) << 16) >> 16) / 32767);
}

/** Every recording still on this device that Tui scored. Tries only a person judged have nothing to compare. */
export async function makeStudy(s: Pick<AppState, "trials" | "child" | "voice">, child: string, now: number, load: (id: string) => Promise<{ samples: Float32Array; rate: number } | undefined>): Promise<Study> {
  const clips: StudyClip[] = [];
  for (const t of s.trials) {
    if (!t.hasClip || !t.engine) continue;
    const rec = await load(t.id);
    if (rec) clips.push({ id: t.id, child, sound: t.sound, level: t.level, text: t.text, tui: t.engine.verdict, score: Math.round(t.engine.score * 1000) / 1000, rate: rec.rate, audio: pack(rec.samples) });
  }
  return { kind: "study", t: now, child, age: s.child?.age ?? 0, voice: s.voice, clips };
}

/** A different order for each therapist, and the same one if they come back tomorrow. */
export function shuffled<T extends { id: string }>(clips: T[], who: string): T[] {
  const place = (id: string) => {
    let h = 2166136261;
    for (const c of `${who}/${id}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    return (h ^ (h >>> 13)) >>> 0;
  };
  return [...clips].sort((a, b) => place(a.id) - place(b.id));
}

export type Heard = "yes" | "not-yet" | "unsure";
export interface Judged { who: string; clip: string; child: string; sound: Sound; level: number; text: string; heard: Heard; tui: Verdict; score: number }

const COLUMNS = ["who", "clip", "child", "sound", "level", "text", "heard", "tui", "score"] as const;
const cell = (v: string | number) => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : String(v));
export const toCsv = (rows: Judged[]) => [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n");

const RowSchema = z.object({
  who: z.string().min(1).max(40), clip: z.string().min(1), child: z.string(), sound: z.enum(SOUNDS), level: z.coerce.number(), text: z.string(),
  heard: z.enum(["yes", "not-yet", "unsure"]), tui: VerdictId, score: z.coerce.number(),
});
/** Reads a file back, even after a spreadsheet has saved it again. Null if it isn't one of ours. */
export function fromCsv(text: string): Judged[] | null {
  const lines = [...text.replace(/^﻿/, "").replaceAll("\r\n", "\n").trim().split(/\n(?=(?:[^"]*"[^"]*")*[^"]*$)/)]
    .map((l) => [...l.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] === undefined ? m[2] : m[1].replaceAll('""', '"'))));
  const head = lines[0];
  if (!COLUMNS.every((c) => head.includes(c)) || lines.length < 2) return null;
  const rows = z.array(RowSchema).safeParse(lines.slice(1).map((l) => Object.fromEntries(head.map((h, i) => [h, l[i]]))));
  return rows.success ? rows.data : null;
}

export interface Agreement { same: number; total: number; percent: number | null; /** Cohen's kappa: agreement beyond what luck would give. */ kappa: number | null }

function agree(pairs: [boolean, boolean][]): Agreement {
  const total = pairs.length;
  const same = pairs.filter(([a, b]) => a === b).length;
  if (!total) return { same, total, percent: null, kappa: null };
  const a = pairs.filter((p) => p[0]).length / total;
  const b = pairs.filter((p) => p[1]).length / total;
  const luck = a * b + (1 - a) * (1 - b);
  return { same, total, percent: (100 * same) / total, kappa: luck > 0.999 ? null : (same / total - luck) / (1 - luck) };
}

export interface Comparison {
  shared: number; children: number;
  /** All three on the same recordings: the ones where nobody said "can't tell". */
  people: Agreement; tuiA: Agreement; tuiB: Agreement;
  /** Tui's average with the two of them, minus their agreement with each other, in points. */
  gap: number | null;
  /** Where the gap would likely land with other children, 95 times in 100. Null with too few children to tell. */
  range: [number, number] | null;
  /** Both therapists said not yet, and Tui said clear. The harmful mistake. */
  passed: { n: number; of: number };
  /** Both said clear, and Tui said not yet. */
  missed: { n: number; of: number };
  /** Left to a grown-up. */
  asked: number;
}

/**
 * Forty tries from one child are not forty children, so whole children are drawn again and again (a cluster bootstrap)
 * to see how much the answer depends on who happened to take part.
 */
function likelyGap(all: { child: string; people: boolean; a: boolean; b: boolean }[]): [number, number] | null {
  const kids = new Map<string, { n: number; lead: number }>();
  for (const x of all) {
    const k = kids.get(x.child) ?? { n: 0, lead: 0 };
    kids.set(x.child, { n: k.n + 1, lead: k.lead + (Number(x.a) + Number(x.b)) / 2 - Number(x.people) });
  }
  const list = [...kids.values()];
  if (list.length < 5) return null;
  let seed = 20261226;
  const pick = () => list[Math.floor((((seed = (seed * 16807) % 2147483647) - 1) / 2147483646) * list.length)];
  const gaps = Array.from({ length: 2000 }, () => {
    let n = 0, lead = 0;
    for (let i = 0; i < list.length; i++) { const k = pick(); n += k.n; lead += k.lead; }
    return (100 * lead) / n;
  }).sort((x, y) => x - y);
  return [gaps[50], gaps[1949]];
}

export function compare(a: Judged[], b: Judged[]): Comparison {
  const other = new Map(b.map((r) => [r.clip, r]));
  const both = a.flatMap((x) => { const y = other.get(x.clip); return y ? [{ x, y }] : []; });
  const all = both.filter(({ x, y }) => x.heard !== "unsure" && y.heard !== "unsure" && x.tui !== "close");
  const yes = (v: string) => v === "yes";
  const people = agree(all.map(({ x, y }) => [yes(x.heard), yes(y.heard)]));
  const tuiA = agree(all.map(({ x }) => [yes(x.tui), yes(x.heard)]));
  const tuiB = agree(all.map(({ x, y }) => [yes(x.tui), yes(y.heard)]));
  const agreed = (heard: Heard) => both.filter(({ x, y }) => x.heard === heard && y.heard === heard).map(({ x }) => x.tui);
  const [wrong, right] = [agreed("not-yet"), agreed("yes")];
  return {
    shared: both.length, children: new Set(both.map(({ x }) => x.child)).size, people, tuiA, tuiB,
    gap: people.percent === null ? null : (tuiA.percent! + tuiB.percent!) / 2 - people.percent,
    range: likelyGap(all.map(({ x, y }) => ({ child: x.child, people: yes(x.heard) === yes(y.heard), a: yes(x.tui) === yes(x.heard), b: yes(x.tui) === yes(y.heard) }))),
    passed: { n: wrong.filter(yes).length, of: wrong.length }, missed: { n: right.filter((v) => v === "not-yet").length, of: right.length },
    asked: both.filter(({ x }) => x.tui === "close").length,
  };
}

/** Below this, the numbers move too much with each recording to say anything. Judgment, not a rule from research. */
export const ENOUGH = { clips: 100, children: 10 };
/** Points. How far behind the therapists Tui may be and still count as hearing what they hear. Also judgment. */
export const GOAL = 5;

export type Outcome = "none" | "early" | "as-often" | "less-often" | "unclear";
/** Only says what would still hold with other children. */
export function outcome(c: Comparison): Outcome {
  if (c.gap === null) return "none";
  if (c.people.total < ENOUGH.clips || c.children < ENOUGH.children || !c.range) return "early";
  return c.range[0] >= -GOAL ? "as-often" : c.range[1] < -GOAL ? "less-often" : "unclear";
}
