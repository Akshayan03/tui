import type { Stats } from "./api";
import { buildPlan, builtInPlanText, SENTENCES, type CheckedWord } from "./check";
import { startingLevels } from "./store";
import type { AppState, Child, Level, Sound, Trial } from "./types";

const DAY = 86_400_000;

function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** An invented child with three weeks of practice, for looking around. Not real data. */
export function sampleState(now: number): Partial<AppState> {
  const rnd = random(42);
  const trials: Trial[] = [];
  const add = (daysAgo: number, sound: Sound, level: Level, chance: number, texts: string[], n = 24) => {
    const start = new Date(now - daysAgo * DAY).setHours(16, 10, 0, 0);
    for (let i = 0; i < n; i++) {
      const right = rnd() < chance;
      const unsure = rnd() < 0.12;
      const score = right ? 0.65 + rnd() * 0.35 : unsure ? 0.36 + rnd() * 0.24 : rnd() * 0.34;
      const engine = score >= 0.62 ? "yes" : score < 0.35 ? "not-yet" : "close";
      const verdict = engine === "close" ? (rnd() < 0.5 ? "yes" : "not-yet") : engine;
      const id = `sample-${daysAgo}-${sound}-${i}`;
      const reviewed = daysAgo < 7 && i % 4 === 0;
      trials.push({
        id, t: start + i * 21_000, sound, level, text: texts[i % texts.length], verdict,
        decidedBy: engine === "close" ? "grown-up" : "engine", engine: { verdict: engine, score },
        self: level >= 2 ? (rnd() < 0.55 + 0.3 * chance === right ? "yes" : "not-sure") : undefined,
        therapist: reviewed ? (rnd() < 0.85 ? (verdict === "yes" ? "yes" : "not-yet") : verdict === "yes" ? "not-yet" : "yes") : undefined,
      });
    }
  };
  const words = ["rabbit", "rain", "ring", "robot", "rocket", "run"];
  const plan: [number, number, Level][] = [[20, 0.3, 0], [18, 0.42, 1], [15, 0.4, 1], [13, 0.55, 1], [11, 0.62, 1], [8, 0.5, 2], [6, 0.58, 2], [4, 0.66, 2], [2, 0.74, 2], [1, 0.8, 2]];
  for (const [d, c, l] of plan) add(d, "r", l, c, l === 0 ? ["rrr"] : l === 1 ? ["ree", "row", "roo"] : words);
  for (const [d, c] of [[6, 0.7], [4, 0.82], [2, 0.86]] as const) add(d, "s", 3, c, ["a wet sock", "my big bus", "hot soup"], 16);
  const child: Child = { nickname: "Mika", age: 7, sounds: ["r", "s"], needs: ["stutter"], interests: "robots and frogs", hasTherapist: true };
  const heard: Record<string, string> = { rabbit: "wabbit", robot: "wobot", sock: "thock", stop: "top" };
  const checked: CheckedWord[] = SENTENCES.flatMap((s) => s.targets.map((t) => ({ sentence: s.id, word: t.word, suggested: t.word === "sock" ? "unsure" : (heard[t.word] ?? "clear"), heard: heard[t.word] ?? "clear" })));
  const talk = { understood: "most" as const, goals: ["join", "wants"], otherLanguage: false };
  const firstPlan = buildPlan(child, checked, talk, now - 21 * DAY);
  return {
    checks: [{ id: "sample", t: now - 21 * DAY, words: checked, talk, plan: firstPlan, text: { ...builtInPlanText(child, firstPlan), source: "built-in" } }],
    child,
    permissions: { consentAt: now - 21 * DAY, keepClips: false, aiTalk: false, aiWriting: false },
    levels: { ...startingLevels(), r: 2, s: 3 },
    trials: trials.sort((a, b) => a.t - b.t),
    talks: [
      { id: "st1", t: now - 5 * DAY, scenario: "ice-cream", childTurns: 5, feeling: "hard" },
      { id: "st2", t: now - 2 * DAY, scenario: "join-game", childTurns: 5, feeling: "okay" },
    ],
    therapistMessage: "I loved your frog story on Tuesday. Try three R words with Dad.",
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
  row("Teo", 6, 2, 3, 27, "k", "Word", 49, 50, 96),
  row("Joon", 7, 1, 3, 30, "blends", "Phrase", 71, 60, 104),
  row("Wes", 10, 3, 2, 18, "r", "Sentence", 66, 63, 58),
];
