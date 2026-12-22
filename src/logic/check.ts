/**
 * The first speech check. A child repeats twelve sentences; each tests chosen words against the
 * specific ways children commonly change them. Software suggests, a grown-up confirms.
 */
import type { Verdict } from "../engine/score";
import { readiness } from "./norms";
import { LEVEL_NAMES, SOUND_LABEL, type Child, type Level, type Sound } from "./types";

export type PatternId = "glide-r" | "glide-l" | "lisp" | "th-f" | "front" | "sh-s" | "stop" | "cluster" | "final";

export interface Pattern {
  name: string;
  /** Plain words for a parent. */
  plain: string;
  /** Age by which it has usually gone, and how we say it. */
  goneBy: number;
  goneText: string;
  /** Humkite can practice this one; the others go to a therapist. */
  sound?: Sound;
  /** Also an ordinary feature of some dialects and languages, so never an error on its own. */
  dialect?: boolean;
}

/** Ages: ASHA, Selected Phonological Patterns. Lisp and TH use Crowe & McLeod (2020). SH: ASHA's "most sounds by 5". */
export const PATTERNS: Record<PatternId, Pattern> = {
  "glide-r": { name: "W for R", plain: "R comes out as W", goneBy: 6, goneText: "6 to 7", sound: "r" },
  "glide-l": { name: "W or Y for L", plain: "L comes out as W or Y", goneBy: 6, goneText: "6 to 7", sound: "l" },
  lisp: { name: "TH for S", plain: "S comes out as TH", goneBy: 5, goneText: "5", sound: "s" },
  "th-f": { name: "F for TH", plain: "TH comes out as F", goneBy: 7, goneText: "7", sound: "th", dialect: true },
  front: { name: "T or D for K or G", plain: "K and G come out as T and D", goneBy: 4, goneText: "4" },
  "sh-s": { name: "S for SH", plain: "SH comes out as S", goneBy: 5, goneText: "5" },
  stop: { name: "Short sounds for long ones", plain: "F and S come out as P and T", goneBy: 3, goneText: "3" },
  cluster: { name: "Dropping one of two sounds", plain: "One of two sounds side by side gets dropped", goneBy: 5, goneText: "4 to 5", dialect: true },
  final: { name: "Dropping the last sound", plain: "The last sound gets dropped", goneBy: 3, goneText: "3", dialect: true },
};

export interface Variant {
  /** Spelled the way it sounds, for the speech model and the grown-up. */
  heard: string;
  pattern: PatternId;
  /** Evidence level at which this variant is as likely as the clear word. See scripts/bench-check.ts. */
  cut: number;
}
export interface TargetWord { word: string; variants: Variant[] }
export interface CheckSentence { id: string; text: string; emoji: string; engine?: "r" | "s"; targets: TargetWord[] }

const v = (heard: string, pattern: PatternId, cut: number): Variant => ({ heard, pattern, cut });

export const SENTENCES: CheckSentence[] = [
  { id: "cat", text: "Can the cat get the cup?", emoji: "🐱", targets: [{ word: "Can", variants: [v("Tan", "front", 0.8)] }, { word: "cat", variants: [v("tat", "front", 3.7)] }, { word: "get", variants: [v("det", "front", -0.3)] }, { word: "cup", variants: [v("tup", "front", 2.5)] }] },
  { id: "rabbit", text: "The rabbit ate a leaf.", emoji: "🐰", engine: "r", targets: [{ word: "rabbit", variants: [v("wabbit", "glide-r", 2.8)] }] },
  { id: "sock", text: "My sock got wet.", emoji: "🧦", engine: "s", targets: [{ word: "sock", variants: [v("thock", "lisp", -4.3), v("tock", "stop", 3.0)] }] },
  { id: "fish", text: "Five fish and a fan.", emoji: "🐟", targets: [{ word: "Five", variants: [v("Pive", "stop", 1.7)] }, { word: "fish", variants: [v("pish", "stop", -2.8)] }, { word: "fan", variants: [v("pan", "stop", 0.9)] }] },
  { id: "leaf", text: "Look at my yellow leaf.", emoji: "🍂", targets: [{ word: "Look", variants: [v("Wook", "glide-l", 6.3)] }, { word: "yellow", variants: [v("yeyow", "glide-l", 0.9)] }, { word: "leaf", variants: [v("weaf", "glide-l", -0.4)] }] },
  { id: "spoon", text: "The spoon fell in the snow.", emoji: "🥄", targets: [{ word: "spoon", variants: [v("poon", "cluster", 1.1)] }, { word: "snow", variants: [v("no", "cluster", 2.3)] }] },
  { id: "robot", text: "The robot can jump.", emoji: "🤖", engine: "r", targets: [{ word: "robot", variants: [v("wobot", "glide-r", -0.2)] }] },
  { id: "sheep", text: "The sheep has a new shoe.", emoji: "🐑", targets: [{ word: "sheep", variants: [v("seep", "sh-s", 6.0)] }, { word: "shoe", variants: [v("sue", "sh-s", 0.7)] }] },
  { id: "dog", text: "The big dog had a nap.", emoji: "🐶", targets: [{ word: "big", variants: [v("bi", "final", -1.1)] }, { word: "dog", variants: [v("daw", "final", 1.9)] }, { word: "nap", variants: [v("na", "final", -1.0)] }] },
  { id: "soup", text: "I ate hot soup.", emoji: "🍲", engine: "s", targets: [{ word: "soup", variants: [v("thoup", "lisp", -4.7), v("toup", "stop", 5.8)] }] },
  { id: "plane", text: "A blue plane can stop.", emoji: "✈️", targets: [{ word: "blue", variants: [v("bue", "cluster", -1.1)] }, { word: "plane", variants: [v("pane", "cluster", -0.2)] }, { word: "stop", variants: [v("top", "cluster", 0.7)] }] },
  { id: "thumb", text: "I think my thumb is cold.", emoji: "👍", targets: [{ word: "think", variants: [v("fink", "th-f", 3.8)] }, { word: "thumb", variants: [v("fum", "th-f", 3.6)] }] },
];

export const swap = (text: string, word: string, heard: string) => text.replace(new RegExp(`\\b${word}\\b`), heard);

/** "clear", a variant's `heard`, or "unsure". */
export type Suggestion = string;
const BAND = 1.5;

/** Turns the speech model's evidence (one number per variant) into a suggestion. */
export function suggest(target: TargetWord, evidence: number[]): Suggestion {
  let best = 0;
  for (let i = 1; i < target.variants.length; i++) if (evidence[i] - target.variants[i].cut > evidence[best] - target.variants[best].cut) best = i;
  const over = evidence[best] - target.variants[best].cut;
  return over > BAND ? target.variants[best].heard : over < -BAND ? "clear" : "unsure";
}

/** The sound measurement and the speech model are independent. If they disagree, nobody guesses. */
export function combine(model: Suggestion, engine: Verdict | null): Suggestion {
  if (engine === null) return model;
  if (engine === "yes") return model === "clear" ? "clear" : "unsure";
  if (engine === "not-yet") return model === "clear" ? "unsure" : model;
  return model === "clear" ? "clear" : model;
}

/** Words the software flagged and the grown-up then judged without seeing its guess. */
export function agreement(words: CheckedWord[]) {
  const judged = words.filter((w) => w.suggested && w.suggested !== "clear" && w.suggested !== "unsure" && w.heard !== "unsure");
  return { flagged: judged.length, same: judged.filter((w) => w.heard === w.suggested).length };
}

export interface CheckedWord {
  sentence: string;
  word: string;
  suggested: Suggestion | null;
  /** What the grown-up heard: "clear", a variant, "other", or "unsure". */
  heard: string;
}

export interface TalkAnswers {
  /** How much someone new understands. */
  understood: "most" | "half" | "little";
  goals: string[];
  otherLanguage: boolean;
}

/** What a parent can pick, and the Talk Time scene that rehearses it. */
export const TALK_GOALS: { id: string; text: string; scene: string }[] = [
  { id: "wants", text: "Asking for what they want", scene: "ice-cream" },
  { id: "join", text: "Joining in with other kids", scene: "join-game" },
  { id: "help", text: "Asking for help", scene: "ask-teacher" },
  { id: "story", text: "Telling a story so others can follow", scene: "tell-story" },
  { id: "no", text: "Saying no or disagreeing", scene: "disagree" },
];

export interface Found { pattern: PatternId; words: string[]; status: "pattern" | "once" }

/** One word is a slip. The same change in two or more words is a pattern. */
export function findPatterns(words: CheckedWord[]): Found[] {
  const by = new Map<PatternId, string[]>();
  for (const w of words) {
    const variant = SENTENCES.find((s) => s.id === w.sentence)?.targets.find((t) => t.word === w.word)?.variants.find((x) => x.heard === w.heard);
    if (variant) by.set(variant.pattern, [...(by.get(variant.pattern) ?? []), `${w.word.toLowerCase()} → ${variant.heard.toLowerCase()}`]);
  }
  return [...by].map(([pattern, list]): Found => ({ pattern, words: list, status: list.length >= 2 ? "pattern" : "once" }))
    .sort((a, b) => b.words.length - a.words.length);
}

export interface Plan {
  focus: { sound: Sound; level: Level; why: string }[];
  later: { sound: Sound; why: string }[];
  refer: string[];
  dialect: PatternId[];
  scenes: string[];
  stutter: boolean;
  recheck: number;
}

export interface CheckResult {
  id: string;
  t: number;
  words: CheckedWord[];
  talk: TalkAnswers;
  plan: Plan;
  text: { overview: string; home: string[]; source: "ai" | "built-in" };
  therapistOk?: number;
}

const WEEK = 7 * 86_400_000;
const targetsOf = (p: PatternId) => SENTENCES.flatMap((s) => s.targets.filter((t) => t.variants.some((x) => x.pattern === p)).map((t) => ({ s: s.id, w: t.word })));

/** How many of a pattern's words somebody could actually judge. */
const judged = (p: PatternId, words: CheckedWord[]) =>
  targetsOf(p).filter((t) => words.some((w) => w.sentence === t.s && w.word === t.w && w.heard !== "unsure")).length;

/** Rules, not AI: the same answers always give the same plan, and a therapist can see why. */
export function buildPlan(child: Child, words: CheckedWord[], talk: TalkAnswers, now: number): Plan {
  const found = findPatterns(words);
  const plan: Plan = { focus: [], later: [], refer: [], dialect: [], scenes: [], stutter: child.stutters, recheck: now + 10 * WEEK };
  // Hustad et al. (2021), 538 children, sentences: 95% are at least half understood by 46 months, and three-quarters by 61.
  if (talk.understood === "little" && child.age >= 4) plan.refer.push(`New people understand only a little of what ${child.nickname} says. By age 4, they understand at least half of what nearly all children say.`);
  if (talk.understood === "half" && child.age >= 5) plan.refer.push(`New people understand about half of what ${child.nickname} says. Soon after age 5, they understand most of what nearly all children say.`);
  if (child.stutters && !child.hasTherapist) plan.refer.push("Stuttering is best supported by a therapist who knows it well.");
  const ready: Plan["focus"] = [];
  for (const f of found) {
    const p = PATTERNS[f.pattern];
    if (p.dialect && talk.otherLanguage) {
      plan.dialect.push(f.pattern);
      continue;
    }
    // One word can be a slip, unless the family was already worried about that sound.
    if (f.status === "once" && !(p.sound && child.sounds.includes(p.sound))) continue;
    const said = `${f.words.length} of ${judged(f.pattern, words)} ${judged(f.pattern, words) === 1 ? "word" : "words"} (${f.words.join(", ")})`;
    if (!p.sound) {
      if (f.status === "pattern" && child.age >= p.goneBy) plan.refer.push(`${p.plain} in ${said}. This has usually gone by age ${p.goneText}.`);
      continue;
    }
    if (readiness(p.sound, child.age) === "wait" && !child.hasTherapist) {
      plan.later.push({ sound: p.sound, why: `${p.plain}, which is common until age ${p.goneText}.` });
      continue;
    }
    // Any clear word means the child can already make the sound sometimes, so start with words.
    const clear = targetsOf(f.pattern).some((t) => words.find((w) => w.sentence === t.s && w.word === t.w)?.heard === "clear");
    const level: Level = clear ? 2 : 0;
    ready.push({ sound: p.sound, level, why: `${p.plain} in ${said}. ${clear ? "Some were already clear, so start with words" : "None were clear yet, so start with the sound alone"}.` });
  }
  const unnamed = words.filter((w) => w.heard === "other").map((w) => w.word.toLowerCase());
  if (unnamed.length >= 2) plan.refer.push(`You heard something Humkite has no name for in: ${unnamed.join(", ")}. A slushy S is one example, and it needs a therapist's ear.`);
  for (const sound of child.sounds)
    if (!found.some((f) => PATTERNS[f.pattern].sound === sound))
      plan.later.push({ sound, why: "You were worried about this one, but no change was picked today. If you still hear it in everyday talking, tell a speech-language pathologist." });
  // Two sounds at once is plenty for one child.
  plan.focus = ready.slice(0, 2);
  plan.later.push(...ready.slice(2).map(({ sound }) => ({ sound, why: "Next, once the first sounds are easier." })));
  plan.scenes = TALK_GOALS.filter((g) => talk.goals.includes(g.id)).map((g) => g.scene);
  if (!plan.scenes.length) plan.scenes = ["ice-cream"];
  return plan;
}

/** What the AI may see: patterns and choices. No nickname, no recordings. */
export function planFacts(child: Child, result: Pick<CheckResult, "words" | "talk" | "plan">) {
  return {
    age: child.age,
    interests: child.interests.slice(0, 80),
    stutters: child.stutters,
    hasTherapist: child.hasTherapist,
    patterns: findPatterns(result.words).filter((f) => !result.plan.dialect.includes(f.pattern)).map((f) => ({ what: PATTERNS[f.pattern].plain, words: f.words.length, tested: judged(f.pattern, result.words), usuallyGoneBy: PATTERNS[f.pattern].goneText })),
    focus: result.plan.focus.map((f) => ({ sound: f.sound, startAt: LEVEL_NAMES[f.level] })),
    later: result.plan.later.map((l) => l.sound),
    seeTherapist: result.plan.refer.length > 0,
    talkGoals: TALK_GOALS.filter((g) => result.talk.goals.includes(g.id)).map((g) => g.text),
  };
}

export function builtInPlanText(child: Child, plan: Plan): { overview: string; home: string[] } {
  const names = plan.focus.map((f) => SOUND_LABEL[f.sound]).join(" and ");
  const overview = [
    plan.refer.length ? "There is something here a speech-language pathologist should look at first." : "",
    names ? `${plan.refer.length ? "In Humkite, the" : "The"} plan starts with ${names}, in short sessions about three days a week.` : "No sound needs practice in Humkite right now, so the plan is about talking with other people.",
    plan.later.length ? `${plan.later.map((l) => SOUND_LABEL[l.sound]).join(" and ")} can wait.` : "",
  ].filter(Boolean).join(" ");
  const home = [
    plan.focus.length ? `Once a day, pick one ${SOUND_LABEL[plan.focus[0].sound]} word${child.interests ? ` about ${child.interests}` : ""} and say it together three times.` : "Take turns telling one small thing about your day.",
    "Answer what was said first. Mention a clear sound second, and leave the unclear ones alone.",
    plan.stutter ? "Wait, keep eye contact, and let every word finish." : "Let your child order or ask for something themselves once a week.",
  ];
  return { overview, home };
}
