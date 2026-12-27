import type { CheckResult } from "./check";
import type { Verdict, VoiceProfile } from "../engine/score";
import type { Need } from "./needs";
import type { Homework } from "./share";
import type { Sound } from "./sounds";

export { SOUND_LABEL, SOUNDS, type Sound } from "./sounds";
export type { Need } from "./needs";
/** 0 the sound alone, 1 syllable, 2 word, 3 phrase, 4 sentence. */
export type Level = 0 | 1 | 2 | 3 | 4;
export const LEVELS: Level[] = [0, 1, 2, 3, 4];
export const LEVEL_NAMES = ["Sound", "Syllable", "Word", "Phrase", "Sentence"] as const;

/** Sounds with an acoustic measure good enough to score. The rest are judged by a person. */
export const isScored = (s: Sound): s is "r" | "s" => s === "r" || s === "s";

export interface Item {
  text: string;
  emoji?: string;
  /** What the voice says aloud, when it differs from `text`. "hiss" and "shh" play one; null means the device can't say it well. */
  speak?: string | "hiss" | "shh" | null;
}

export interface Trial {
  id: string;
  t: number;
  sound: Sound;
  level: Level;
  text: string;
  /** Final call. "close" means nobody has decided yet; it never counts for or against the child. */
  verdict: Verdict;
  decidedBy: "engine" | "grown-up" | "therapist";
  /** What the engine alone said, kept so its agreement with people can be measured. */
  engine?: { verdict: Verdict; score: number };
  /** The child's own rating before seeing feedback. */
  self?: "yes" | "not-sure";
  hasClip?: boolean;
  therapist?: "yes" | "not-yet";
}

export interface TalkTurn {
  who: "child" | "tui";
  text: string;
}

export interface TalkSession {
  id: string;
  t: number;
  scenario: string;
  childTurns: number;
  feeling?: Feeling;
  /** Set when something a child said needs a trained adult. Shown to the therapist only. */
  concern?: string;
}

export type Feeling = "easy" | "okay" | "hard";

export interface LadderStep {
  id: string;
  text: string;
  done?: { t: number; feeling: Feeling };
}

export interface Child {
  nickname: string;
  /** The animal they tap to say it's their turn. */
  face?: string;
  /** Whether Tui reads the screen out. Unset, it depends on their age. */
  aloud?: boolean;
  age: number;
  sounds: Sound[];
  /** What a parent notices beyond single sounds. */
  needs: Need[];
  interests: string;
  hasTherapist: boolean;
}

export interface Permissions {
  consentAt: number;
  /** Keep recordings on this device for the therapist to review. Off by default. */
  keepClips: boolean;
  /** Two separate choices, both off by default, and neither ever sends audio. */
  /** AI talks with the child: sends the child's typed-out words with recognized details removed, and age. */
  aiTalk: boolean;
  /** AI writes for grown-ups: sends age, interests and results, never the child's words. */
  aiWriting: boolean;
}

export interface NoteRecord {
  id: string;
  t: number;
  text: string;
  approved: boolean;
}

/** One Guess Game: how often a listener who didn't know the word heard the right one. */
export interface GuessRound {
  id: string;
  t: number;
  sound: Sound;
  right: number;
  total: number;
}

export interface AppState {
  version: 1;
  /** Tells children on one device apart. Random, and never leaves it except in a backup. */
  kid: string;
  child: Child | null;
  permissions: Permissions | null;
  voice: VoiceProfile | null;
  levels: Record<Sound, Level>;
  trials: Trial[];
  talks: TalkSession[];
  ladder: LadderStep[];
  /** Words a family or therapist added for saying together. */
  myWords: string[];
  /** `homework` marks words that came with an assignment, so the next one replaces them. */
  packs: { sound: Sound; level: Level; items: Item[]; homework?: true }[];
  notes: NoteRecord[];
  therapistMessage: string;
  /** First speech checks, oldest first. */
  checks: CheckResult[];
  /** A therapist already chose the sounds, so the check was skipped. */
  skippedCheck: boolean;
  /** What a therapist assigned, from a link the family opened. */
  homework: Homework | null;
  /** This family's own report code, made the first time they share without homework. */
  shareId: string;
  guesses: GuessRound[];
  tree: { flowers: number; day: string; today: number };
}
