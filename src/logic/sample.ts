import type { Stats } from "./api";
import { buildPlan, builtInPlanText, SENTENCES, type CheckedWord } from "./check";
import { startingLevels } from "./store";
import { demoVoice } from "./demo";
import { isScored, LEVEL_NAMES, type AppState, type Child, type Level, type Sound, type Trial } from "./types";
import type { Case } from "./caseload";
import { dayNumber } from "./share";

const DAY = 86_400_000;

function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** An invented child with three weeks of practice, for looking around and for the demo. Not real data. */
export function sampleState(now: number): Partial<AppState> {
  const rnd = random(42);
  const trials: Trial[] = [];
  const add = (daysAgo: number, sound: Sound, level: Level, chance: number, texts: string[], n = 24) => {
    const day = new Date(now);
    day.setDate(day.getDate() - daysAgo);
    const start = day.setHours(16, 10, 0, 0);
    for (let i = 0; i < n; i++) {
      const right = rnd() < chance;
      const base = { id: `sample-${daysAgo}-${sound}-${i}`, t: start + i * 21_000, sound, level, text: texts[i % texts.length], self: level >= 2 ? (rnd() < 0.55 + 0.3 * chance === right ? "yes" as const : "not-sure" as const) : undefined };
      if (!isScored(sound)) {
        trials.push({ ...base, verdict: right ? "yes" : "not-yet", decidedBy: "grown-up" });
        continue;
      }
      const unsure = rnd() < 0.12;
      const score = right ? 0.65 + rnd() * 0.35 : unsure ? 0.36 + rnd() * 0.24 : rnd() * 0.34;
      const engine = score >= 0.62 ? "yes" : score < 0.35 ? "not-yet" : "close";
      const verdict = engine === "close" ? (rnd() < 0.5 ? "yes" : "not-yet") : engine;
      const reviewed = daysAgo < 7 && i % 4 === 0;
      trials.push({
        ...base, verdict, decidedBy: engine === "close" ? "grown-up" : "engine", engine: { verdict: engine, score },
        therapist: reviewed ? (rnd() < 0.85 ? (verdict === "yes" ? "yes" : "not-yet") : verdict === "yes" ? "not-yet" : "yes") : undefined,
      });
    }
  };
  const plan: [number, number, Level][] = [[20, 0.3, 0], [18, 0.45, 0], [15, 0.62, 0], [13, 0.8, 0], [11, 0.35, 1], [8, 0.5, 1], [6, 0.58, 1], [4, 0.66, 1], [2, 0.72, 1], [1, 0.78, 1]];
  for (const [d, c, l] of plan) add(d, "r", l, c, l === 0 ? ["rrr"] : ["ray", "rye", "row", "roo"]);
  for (const [d, c] of [[11, 0.45], [8, 0.55], [6, 0.7], [4, 0.76], [2, 0.84]] as const) add(d, "k", 2, c, ["cat", "cup", "key", "cow"], 16);
  const child: Child = { nickname: "Mika", aloud: false, age: 7, sounds: ["r", "k"], needs: ["stutter"], interests: "robots and frogs", hasTherapist: true };
  const heard: Record<string, string> = { rabbit: "wabbit", robot: "wobot", cat: "tat", cup: "tup" };
  const checked: CheckedWord[] = SENTENCES.flatMap((s) => s.targets.map((t) => ({ sentence: s.id, word: t.word, suggested: t.word === "cup" ? "unsure" : (heard[t.word] ?? "clear"), heard: heard[t.word] ?? "clear" })));
  const talk = { understood: "most" as const, goals: ["join", "wants"], otherLanguage: false };
  const firstPlan = buildPlan(child, checked, talk, now - 21 * DAY);
  const note = "I loved your frog story! Try three R words with Dad.";
  return {
    checks: [{ id: "sample", t: now - 21 * DAY, words: checked, talk, plan: firstPlan, text: { ...builtInPlanText(child, firstPlan), source: "built-in" } }],
    child,
    voice: demoVoice(),
    permissions: { consentAt: now - 21 * DAY, keepClips: false, aiTalk: false, aiWriting: false },
    levels: { ...startingLevels(), r: 1, k: 2 },
    trials: trials.sort((a, b) => a.t - b.t),
    talks: [
      { id: "st1", t: now - 5 * DAY, scenario: "ice-cream", childTurns: 5, feeling: "hard" },
      { id: "st2", t: now - 2 * DAY, scenario: "join-game", childTurns: 5, feeling: "okay" },
    ],
    guesses: [{ id: "sg1", t: now - 6 * DAY, sound: "k", right: 2, total: 4 }, { id: "sg2", t: now - 2 * DAY, sound: "k", right: 3, total: 3 }],
    tree: { flowers: 20, day: "", today: 0 },
    homework: { v: 1, id: "samplemika", t: now - 5 * DAY, sounds: [{ s: "r", l: 1, w: ["robot", "rocket"] }, { s: "k", l: 2, w: ["cat", "duck", "rocket"] }], rounds: 3, days: 3, hold: false, note },
    skippedCheck: true,
    therapistMessage: note,
  };
}

export interface CaseRow {
  id: string;
  name: string;
  age: number;
  sample: boolean;
  daysSince: number | null;
  stats: Stats;
}

const row = (name: string, age: number, daysSince: number, days: number, minutes: number, sound: Sound, level: string, percent: number | null, previousPercent: number | null, decided: number): CaseRow => ({
  id: `sample-${name}`, name, age, sample: true, daysSince,
  stats: { age, days, minutes, talks: 1, engineAgreement: { same: 0, total: 0 }, sounds: [{ sound, level, weekTries: decided, tries: decided, decided, percent, previousPercent, selfAgreement: null }] },
});

/** Invented caseload so the triage view can be judged with more than one child in it. */
export const SAMPLE_CASES: CaseRow[] = [
  row("Bennett", 8, 11, 0, 0, "r", "Syllable", null, 52, 0),
  row("Ana", 9, 1, 4, 41, "r", "Word", 88, 74, 142),
  row("Teo", 6, 2, 3, 27, "sh", "Word", 49, 50, 96),
  row("Joon", 7, 1, 3, 30, "blends", "Phrase", 71, 60, 104),
  row("Wes", 10, 3, 2, 18, "r", "Sentence", 66, 63, 58),
];

/** The same invented children as full cases, so the demo can open any of them. */
export function sampleCases(now: number): Case[] {
  return SAMPLE_CASES.map((c, n) => {
    const x = c.stats.sounds[0];
    const l = LEVEL_NAMES.indexOf(x.level as (typeof LEVEL_NAMES)[number]) as Level;
    const id = `sample${c.name.toLowerCase()}`.slice(0, 16);
    const quiet = c.stats.days === 0;
    const to = x.percent ?? x.previousPercent!;
    const from = Math.max(20, to - 26 + n * 4);
    const today = dayNumber(now);
    const t = now - (quiet ? 4 : c.daysSince!) * DAY;
    return {
      id, label: c.name, age: c.age, addedAt: now - 40 * DAY, sample: true,
      homework: { v: 1, id, t: now - 8 * DAY, sounds: [{ s: x.sound, l, w: [] }], rounds: 6, days: 3, hold: false, note: "" },
      reports: [{
        v: 1, id, t, days: c.stats.days, minutes: c.stats.minutes, talks: 1,
        sounds: [{ s: x.sound, l, w: x.weekTries, n: x.tries, d: x.decided, p: x.percent, q: x.previousPercent, self: null, g: [3, 5] as [number, number],
          pts: [0, 1, 2, 3, 4, 5].map((i) => [today - (quiet ? 26 : 16) + i * 3 - c.daysSince! + 1, Math.round(from + ((to - from) * i) / 5 + (i % 2 ? 3 : 0) * (i < 5 ? 1 : 0)), 24, l] as [number, number, number, Level]) }],
      }],
    } satisfies Case;
  });
}
