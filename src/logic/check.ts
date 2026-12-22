/**
 * The first speech check. A child repeats short sentences; each tests chosen words against the specific ways
 * children commonly change them. Software suggests, a grown-up confirms.
 */
import type { Verdict } from "../engine/score";
import { NEEDS, type Need } from "./needs";
import { EXPECTED_BY, readiness } from "./norms";
import { cap, firstStep, inWords, wordFor } from "./sounds";
import { LEVEL_NAMES, type Child, type Level, type Sound } from "./types";

export type PatternId =
  | "glide-r" | "glide-l" | "lisp" | "lateral" | "th-f" | "dh-d" | "front-k" | "front-g" | "ng-n" | "back-t"
  | "sh-s" | "ch-sh" | "j-d" | "stop-f" | "stop-s" | "v-b" | "z-s" | "voice-p" | "h-drop" | "nose"
  | "cluster" | "final" | "weak";

export interface Pattern {
  name: string;
  /** Plain words for a parent. */
  plain: string;
  /** Age by which it has usually gone, and how we say it. */
  goneBy: number;
  goneText: string;
  /** What Tui practices for it. Without one, it goes to a professional and nothing is drilled. */
  sound?: Sound;
  /** Also an ordinary feature of some dialects, or of English spoken by families with another language. */
  dialect?: boolean;
  /** Not part of ordinary learning at any age, so a therapist should hear it. The reason why. */
  unusual?: string;
}

/**
 * Ages: ASHA, Selected Phonological Patterns, for w-for-R, W-for-L, fronting, stopping, clusters, last sounds and weak beats.
 * The rest use the age each sound is expected by (see norms.ts).
 */
export const PATTERNS: Record<PatternId, Pattern> = {
  "glide-r": { name: "W for R", plain: "R comes out as W", goneBy: 6, goneText: "6 to 7", sound: "r" },
  "glide-l": { name: "W or Y for L", plain: "L comes out as W or Y", goneBy: 6, goneText: "6 to 7", sound: "l" },
  lisp: { name: "TH for S", plain: "S comes out as TH", goneBy: 5, goneText: "5", sound: "s" },
  lateral: { name: "Slushy S (lateral)", plain: "S, SH or CH sounds slushy, with air out of the sides", goneBy: 4, goneText: "", unusual: "Children don't usually grow out of this one, and it needs a therapist's ear and hands-on teaching." },
  "th-f": { name: "F for TH", plain: "TH comes out as F", goneBy: 7, goneText: "7", sound: "th", dialect: true },
  "dh-d": { name: "D for TH", plain: "The TH in “this” comes out as D", goneBy: 7, goneText: "7", sound: "dh", dialect: true },
  "front-k": { name: "T for K", plain: "K comes out as T", goneBy: 4, goneText: "4", sound: "k" },
  "front-g": { name: "D for G", plain: "G comes out as D", goneBy: 4, goneText: "4", sound: "g" },
  "ng-n": { name: "N for NG", plain: "NG comes out as N", goneBy: 4, goneText: "4", sound: "ng", dialect: true },
  "back-t": { name: "K for T", plain: "T comes out as K", goneBy: 4, goneText: "4", sound: "t", unusual: "Most children do this the other way round, so a therapist should hear it." },
  "sh-s": { name: "S for SH", plain: "SH comes out as S", goneBy: 5, goneText: "5", sound: "sh" },
  "ch-sh": { name: "SH for CH", plain: "CH comes out as SH", goneBy: 5, goneText: "4 to 5", sound: "ch", dialect: true },
  "j-d": { name: "D for J", plain: "J comes out as D", goneBy: 5, goneText: "5", sound: "j" },
  "stop-f": { name: "P for F", plain: "F comes out as P", goneBy: 3, goneText: "3", sound: "f", dialect: true },
  "stop-s": { name: "T for S", plain: "S comes out as T", goneBy: 3, goneText: "3", sound: "s" },
  "v-b": { name: "B for V", plain: "V comes out as B", goneBy: 5, goneText: "4 to 5", sound: "v", dialect: true },
  "z-s": { name: "S for Z", plain: "Z comes out as S", goneBy: 5, goneText: "5", sound: "z", dialect: true },
  "voice-p": { name: "B for P", plain: "P comes out as B", goneBy: 4, goneText: "4", sound: "p", dialect: true },
  "h-drop": { name: "Dropping H", plain: "H goes missing at the start", goneBy: 4, goneText: "4", sound: "h", dialect: true },
  nose: { name: "B or D for M or N", plain: "M and N come out as B and D", goneBy: 4, goneText: "", unusual: "This can be a blocked nose or large adenoids. If it isn't just a cold, ask your doctor to look." },
  cluster: { name: "Dropping one of two sounds", plain: "One of two sounds side by side gets dropped", goneBy: 5, goneText: "4 to 5", sound: "blends", dialect: true },
  final: { name: "Dropping the last sound", plain: "The last sound gets dropped", goneBy: 3, goneText: "3", sound: "ends", dialect: true },
  weak: { name: "Dropping a beat", plain: "Long words lose a beat", goneBy: 4, goneText: "4", sound: "long" },
};

export interface Variant {
  /** Spelled the way it sounds, for the speech model and the grown-up. */
  heard: string;
  pattern: PatternId;
  /** Evidence level at which this variant is as likely as the clear word. See scripts/bench-check.ts. */
  cut: number;
}
/** `ear` lists changes no spelling can show, so the speech model is never asked and only a person can pick them. */
export interface TargetWord { word: string; variants: Variant[]; ear?: { heard: string; pattern: PatternId }[] }
export interface CheckSentence { id: string; text: string; emoji: string; engine?: "r" | "s"; targets: TargetWord[] }

const v = (heard: string, pattern: PatternId, cut: number): Variant => ({ heard, pattern, cut });
const SLUSHY: TargetWord["ear"] = [{ heard: "slushy", pattern: "lateral" }];

/** Where Tui offers a break. The first half holds the sounds children change most. */
export const HALF = 12;

export const SENTENCES: CheckSentence[] = [
  { id: "cat", text: "Can the cat get the cup?", emoji: "🐱", targets: [{ word: "Can", variants: [v("Tan", "front-k", 3.4)] }, { word: "cat", variants: [v("tat", "front-k", 6.1)] }, { word: "get", variants: [v("det", "front-g", 3.2)] }, { word: "cup", variants: [v("tup", "front-k", 3.7)] }] },
  { id: "rabbit", text: "The rabbit ate a leaf.", emoji: "🐰", engine: "r", targets: [{ word: "rabbit", variants: [v("wabbit", "glide-r", 2.8)] }] },
  { id: "sock", text: "My sock got wet.", emoji: "🧦", engine: "s", targets: [{ word: "sock", variants: [v("thock", "lisp", -4.3), v("tock", "stop-s", 3.0)], ear: SLUSHY }] },
  { id: "fish", text: "Five fish and a fan.", emoji: "🐟", targets: [{ word: "Five", variants: [v("Pive", "stop-f", 1.7)] }, { word: "fish", variants: [v("pish", "stop-f", -2.8)] }, { word: "fan", variants: [v("pan", "stop-f", 0.9)] }] },
  { id: "leaf", text: "Look at my yellow leaf.", emoji: "🍂", targets: [{ word: "Look", variants: [v("Wook", "glide-l", 6.3)] }, { word: "yellow", variants: [v("yeyow", "glide-l", 0.9)] }, { word: "leaf", variants: [v("weaf", "glide-l", -0.4)] }] },
  { id: "spoon", text: "The spoon fell in the snow.", emoji: "🥄", targets: [{ word: "spoon", variants: [v("poon", "cluster", 1.1)] }, { word: "snow", variants: [v("no", "cluster", 2.3)] }] },
  { id: "robot", text: "The robot can jump.", emoji: "🤖", engine: "r", targets: [{ word: "robot", variants: [v("wobot", "glide-r", -0.2)] }] },
  { id: "sheep", text: "The sheep has a new shoe.", emoji: "🐑", targets: [{ word: "sheep", variants: [v("seep", "sh-s", 6.0)], ear: SLUSHY }, { word: "shoe", variants: [v("sue", "sh-s", 0.7)] }] },
  { id: "dog", text: "The big dog had a nap.", emoji: "🐶", targets: [{ word: "big", variants: [v("bi", "final", -1.1)] }, { word: "dog", variants: [v("daw", "final", 1.9)] }, { word: "nap", variants: [v("na", "final", -1.0)] }] },
  { id: "soup", text: "I ate hot soup.", emoji: "🍲", engine: "s", targets: [{ word: "soup", variants: [v("thoup", "lisp", -4.7), v("toup", "stop-s", 5.8)], ear: SLUSHY }] },
  { id: "plane", text: "A blue plane can stop.", emoji: "✈️", targets: [{ word: "blue", variants: [v("bue", "cluster", -1.1)] }, { word: "plane", variants: [v("pane", "cluster", -0.2)] }, { word: "stop", variants: [v("top", "cluster", 0.7)] }] },
  { id: "thumb", text: "I think my thumb is cold.", emoji: "👍", targets: [{ word: "think", variants: [v("fink", "th-f", 3.8)] }, { word: "thumb", variants: [v("fum", "th-f", 3.6)] }] },
  { id: "goat", text: "The goat can go home.", emoji: "🐐", targets: [{ word: "goat", variants: [v("doat", "front-g", -1.1)] }, { word: "go", variants: [v("doe", "front-g", 5)] }] },
  { id: "chair", text: "The chair has cheese on it.", emoji: "🧀", targets: [{ word: "chair", variants: [v("share", "ch-sh", 1.9)], ear: SLUSHY }, { word: "cheese", variants: [v("sheese", "ch-sh", -2.7)] }] },
  { id: "banana", text: "A banana and a tomato.", emoji: "🍌", targets: [{ word: "banana", variants: [v("nana", "weak", 6.3)] }, { word: "tomato", variants: [v("mato", "weak", 2.2)] }] },
  { id: "juice", text: "Jump and get the juice.", emoji: "🧃", targets: [{ word: "Jump", variants: [v("Dump", "j-d", 1.8)] }, { word: "juice", variants: [v("doose", "j-d", 1.2)] }] },
  { id: "van", text: "The van is very big.", emoji: "🚐", targets: [{ word: "van", variants: [v("ban", "v-b", -0.1)] }, { word: "very", variants: [v("berry", "v-b", 6.3)] }] },
  { id: "zoo", text: "The zebra is at the zoo.", emoji: "🦓", targets: [{ word: "zebra", variants: [v("sebra", "z-s", 10)] }, { word: "zoo", variants: [], ear: [{ heard: "soo", pattern: "z-s" }] }] },
  { id: "mother", text: "This is for my mother.", emoji: "🎁", targets: [{ word: "This", variants: [v("Dis", "dh-d", 4.8)] }, { word: "mother", variants: [v("mudder", "dh-d", 5.6)] }] },
  { id: "horse", text: "I put a hat on a horse.", emoji: "🐴", targets: [{ word: "hat", variants: [v("at", "h-drop", 4.4)] }, { word: "horse", variants: [v("orse", "h-drop", 2.3)] }] },
  { id: "king", text: "The king has a ring.", emoji: "🤴", targets: [{ word: "king", variants: [v("kin", "ng-n", 5.1)] }, { word: "ring", variants: [v("rin", "ng-n", 3.4)] }] },
  { id: "pig", text: "The pig ate a pie.", emoji: "🐷", targets: [{ word: "pig", variants: [v("big", "voice-p", 0.5)] }, { word: "pie", variants: [v("bye", "voice-p", -4.3)] }] },
  { id: "tub", text: "Ten toes in the tub.", emoji: "🛁", targets: [{ word: "Ten", variants: [v("Ken", "back-t", -4.5)] }, { word: "toes", variants: [v("coes", "back-t", 5.3)] }, { word: "tub", variants: [v("cub", "back-t", 4.9)] }] },
  { id: "nest", text: "Mom saw a nest at night.", emoji: "🪺", targets: [{ word: "Mom", variants: [v("Bob", "nose", -0.4)] }, { word: "nest", variants: [v("dest", "nose", -1.5)] }, { word: "night", variants: [v("dight", "nose", -1.3)] }] },
];

export const swap = (text: string, word: string, heard: string) => text.replace(new RegExp(`\\b${word}\\b`), heard);

/** "clear", a variant's `heard`, or "unsure". */
export type Suggestion = string;
const BAND = 1.5;

/** Turns the speech model's evidence (one number per variant) into a suggestion. */
export function suggest(target: TargetWord, evidence: number[]): Suggestion {
  // Words with no variants are judged by a person only.
  const all = target.variants.map((x, i) => ({ heard: x.heard, likely: evidence[i], over: evidence[i] - x.cut }));
  const heard = all.filter((x) => x.over > BAND);
  // Each number is measured against the same clear word, so when two changes both fit, the larger is the likelier.
  if (heard.length) return heard.reduce((x, y) => (y.likely > x.likely ? y : x)).heard;
  return all.length && all.every((x) => x.over < -BAND) ? "clear" : "unsure";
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

/** The change a person picked, if it has a name. */
export function patternOf(w: Pick<CheckedWord, "sentence" | "word" | "heard">): PatternId | undefined {
  const t = SENTENCES.find((s) => s.id === w.sentence)?.targets.find((x) => x.word === w.word);
  return [...(t?.variants ?? []), ...(t?.ear ?? [])].find((x) => x.heard === w.heard)?.pattern;
}

/** One word is a slip. The same change in two or more words is a pattern. */
export function findPatterns(words: CheckedWord[]): Found[] {
  const by = new Map<PatternId, string[]>();
  for (const w of words) {
    const pattern = patternOf(w);
    if (pattern) by.set(pattern, [...(by.get(pattern) ?? []), `${w.word.toLowerCase()} → ${w.heard.toLowerCase()}`]);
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
  /** What the family ticked beyond single sounds. */
  needs: Need[];
  /** Patterns nobody listened for, because the child stopped early. */
  unheard: number;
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
const targetsOf = (p: PatternId) => SENTENCES.flatMap((s) => s.targets.filter((t) => [...t.variants, ...(t.ear ?? [])].some((x) => x.pattern === p)).map((t) => ({ s: s.id, w: t.word })));

/** How many of a pattern's words somebody could actually judge. */
const judged = (p: PatternId, words: CheckedWord[]) =>
  targetsOf(p).filter((t) => words.some((w) => w.sentence === t.s && w.word === t.w && w.heard !== "unsure")).length;

/** Rules, not AI: the same answers always give the same plan, and a therapist can see why. */
export function buildPlan(child: Child, words: CheckedWord[], talk: TalkAnswers, now: number): Plan {
  const found = findPatterns(words);
  const plan: Plan = { focus: [], later: [], refer: [], dialect: [], scenes: [], needs: child.needs, unheard: 0, recheck: now + 10 * WEEK };
  plan.unheard = (Object.keys(PATTERNS) as PatternId[]).filter((p) => judged(p, words) === 0).length;
  // Hustad et al. (2021), 538 children, sentences: 95% are at least half understood by 46 months, and three-quarters by 61.
  if (talk.understood === "little" && child.age >= 4) plan.refer.push(`New people understand only a little of what ${child.nickname} says. By age 4, they understand at least half of what nearly all children say.`);
  if (talk.understood === "half" && child.age >= 5) plan.refer.push(`New people understand about half of what ${child.nickname} says. Soon after age 5, they understand most of what nearly all children say.`);
  for (const n of child.needs) if (NEEDS[n].always || !child.hasTherapist) plan.refer.push(NEEDS[n].see);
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
    if (f.status === "pattern" && p.unusual) plan.refer.push(`${p.plain}, in ${said}. ${p.unusual}`);
    // Tui can practice these, but a change that should have gone a year or more ago deserves a proper look too.
    else if (f.status === "pattern" && !child.hasTherapist && child.age > p.goneBy && p.goneBy <= 4) plan.refer.push(`${p.plain} in ${said}. This has usually gone by age ${p.goneText}.`);
    if (!p.sound || (p.unusual && !child.hasTherapist)) continue;
    if (readiness(p.sound, child.age) === "wait" && !child.hasTherapist) {
      plan.later.push({ sound: p.sound, why: `${p.plain}, which is common until age ${p.goneText}.` });
      continue;
    }
    // Any clear word means the child can already make the sound sometimes, so start with words.
    const clear = targetsOf(f.pattern).some((t) => words.find((w) => w.sentence === t.s && w.word === t.w)?.heard === "clear");
    const level: Level = clear ? 2 : 0;
    // S can be changed in two ways. It is still one sound to practice.
    if (ready.some((r) => r.sound === p.sound)) continue;
    ready.push({ sound: p.sound, level, why: `${p.plain} in ${said}. ${clear ? "Some were already clear, so start with words" : `None were clear yet, so start ${firstStep(p.sound) === "Sound" ? "with the sound alone" : "in slow motion"}`}.` });
  }
  const unnamed = words.filter((w) => w.heard === "other").map((w) => w.word.toLowerCase());
  if (unnamed.length >= 2) plan.refer.push(`You heard something Tui has no name for in: ${unnamed.join(", ")}. That needs a therapist's ear.`);
  for (const sound of child.sounds)
    if (!found.some((f) => PATTERNS[f.pattern].sound === sound))
      plan.later.push({ sound, why: "You were worried about this one, but no change was picked today. If you still hear it in everyday talking, tell a speech-language pathologist." });
  if (ready.length >= 4 && !child.hasTherapist) plan.refer.push(`${ready.length} different sounds were changed. When that many are, a therapist should choose the order.`);
  // Two at once is plenty. What the family worries about goes first, then whatever is most overdue for this age.
  const worry = (x: { sound: Sound }) => (child.sounds.includes(x.sound) ? 0 : 1);
  ready.sort((a, b) => worry(a) - worry(b) || EXPECTED_BY[a.sound] - EXPECTED_BY[b.sound]);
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
    needs: child.needs,
    hasTherapist: child.hasTherapist,
    patterns: findPatterns(result.words).filter((f) => !result.plan.dialect.includes(f.pattern)).map((f) => ({ what: PATTERNS[f.pattern].plain, words: f.words.length, tested: judged(f.pattern, result.words), usuallyGoneBy: PATTERNS[f.pattern].goneText })),
    focus: result.plan.focus.map((f) => ({ sound: f.sound, startAt: LEVEL_NAMES[f.level] })),
    later: result.plan.later.map((l) => l.sound),
    seeTherapist: result.plan.refer.length > 0,
    talkGoals: TALK_GOALS.filter((g) => result.talk.goals.includes(g.id)).map((g) => g.text),
  };
}

export function builtInPlanText(child: Child, plan: Plan): { overview: string; home: string[] } {
  const names = plan.focus.map((f) => inWords(f.sound)).join(" and ");
  const overview = [
    plan.refer.length ? "There is something here a professional should look at first." : "",
    names ? `${plan.refer.length ? "In Tui, the" : "The"} plan starts with ${names}, in short sessions about three days a week.` : "No sound needs practice in Tui right now, so the plan is about talking with other people.",
    plan.later.length ? cap(`${plan.later.map((l) => inWords(l.sound)).join(" and ")} can wait.`) : "",
  ].filter(Boolean).join(" ");
  const home = [
    plan.focus.length ? `Once a day, pick one ${wordFor(plan.focus[0].sound)}${child.interests ? ` about ${child.interests}` : ""} and say it together three times.` : "Take turns telling one small thing about your day.",
    "Answer what was said first. Mention a clear sound second, and leave the unclear ones alone.",
    plan.needs.length ? NEEDS[plan.needs[0]].home.do : "Let your child order or ask for something themselves once a week.",
  ];
  return { overview, home };
}
