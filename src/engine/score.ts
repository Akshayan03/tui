import { formantTrack, friction, type Track } from "./analysis";
import { median, percentile, ramp, rms } from "./dsp";

/** What we learn about one child's voice in the warm-up. Every later score is relative to this. */
export interface VoiceProfile {
  /** Neutral third resonance from "uhh", Hz. */
  refF3: number;
  /** Pitch-of-hiss of the child's own "shh", Hz, or null if we could not hear one (then S is judged by a grown-up). */
  shCentroid: number | null;
  /** Recording rate used, so we notice when the microphone changes. */
  sampleRate: number;
  /** Set only by the demo's computer voice, so a real child is never scored against it. */
  demo?: true;
}

export type Verdict = "yes" | "close" | "not-yet";

export type Problem = "quiet" | "clipped" | "short" | "noisy" | "unclear" | "mic-range";

export type Result =
  | { ok: true; score: number; verdict: Verdict }
  | { ok: false; problem: Problem };

export type ScoredSound = "r" | "s";

/** Above YES counts as correct; below NOT_YET does not. Between is genuinely ambiguous. */
export const YES = 0.62;
export const NOT_YET = 0.35;

export const verdictFor = (score: number): Verdict => (score >= YES ? "yes" : score < NOT_YET ? "not-yet" : "close");

/** Rejects recordings no honest score could come from. These are never counted against a child. */
export function qualityProblem(x: Float32Array, rate: number): Problem | null {
  if (x.length < rate * 0.15) return "short";
  const frame = Math.round(rate * 0.02);
  const levels: number[] = [];
  let clipped = 0;
  for (let s = 0; s + frame <= x.length; s += frame) levels.push(rms(x, s, s + frame));
  for (let i = 0; i < x.length; i++) if (Math.abs(x[i]) > 0.985) clipped++;
  const loud = percentile(levels, 0.95);
  const floor = percentile(levels, 0.05);
  if (loud < 0.004) return "quiet";
  if (clipped > x.length * 0.01) return "clipped";
  if (x.length > rate * 0.6 && loud < floor * 3) return "noisy";
  return null;
}

/**
 * How R-like one instant is, 0-1. An American English R pulls the third resonance down until it
 * almost meets the second. The F2 limits stop "k" and "ee", which narrow the gap another way.
 */
export function rhoticity(f: { f2: number; f3: number }, refF3: number): number {
  const drop = ramp(f.f3 / refF3, 0.86, 0.71);
  const together = ramp((f.f3 - f.f2) / refF3, 0.46, 0.27);
  const place = Math.min(ramp(f.f2 / refF3, 0.26, 0.34), ramp(f.f2 / refF3, 0.66, 0.58));
  return Math.sqrt(drop * together) * place;
}

/** Best 50 ms stretch, so one stray frame cannot pass or fail a word. */
function bestStretch(track: Track[], refF3: number): number {
  let best = 0;
  for (let i = 0; i + 4 < track.length; i++) {
    if (track[i + 4].t - track[i].t > 0.06) continue;
    best = Math.max(best, median(track.slice(i, i + 5).map((f) => rhoticity(f, refF3))));
  }
  return best;
}

export function scoreR(x: Float32Array, rate: number, profile: VoiceProfile): Result {
  const problem = qualityProblem(x, rate);
  if (problem) return { ok: false, problem };
  const track = formantTrack(x, rate, profile.refF3);
  if (track.length < 6) return { ok: false, problem: "unclear" };
  const score = bestStretch(track, profile.refF3);
  return { ok: true, score, verdict: verdictFor(score) };
}

/** Lowest recording rate that still contains the energy of an S. Bluetooth headsets often fail this. */
export const MIN_S_RATE = 32000;

export function scoreS(x: Float32Array, rate: number, profile: VoiceProfile): Result {
  const problem = qualityProblem(x, rate);
  if (problem) return { ok: false, problem };
  if (rate < MIN_S_RATE || !profile.shCentroid) return { ok: false, problem: "mic-range" };
  const f = friction(x, rate);
  // No hiss at all is a real answer: the sound was left out or replaced.
  if (!f) return { ok: true, score: 0, verdict: "not-yet" };
  if (f.cutOff) return { ok: false, problem: "mic-range" };
  const high = ramp(f.centroid / profile.shCentroid, 1.12, 1.45);
  // S and a frontal lisp ("th") overlap in pitch and differ mainly in focus and loudness, so these
  // two ramps are deliberately wide: a borderline S lands in "close" and goes to a person.
  const focused = ramp(f.spread / f.centroid, 0.32, 0.2);
  const strong = ramp(f.levelDb, -27, -16);
  const score = high * Math.sqrt(focused * strong);
  return { ok: true, score, verdict: verdictFor(score) };
}

export const score = (sound: ScoredSound, x: Float32Array, rate: number, profile: VoiceProfile): Result =>
  sound === "r" ? scoreR(x, rate, profile) : scoreS(x, rate, profile);

/** Neutral F3 from a held "uhh", or null if it was not steady enough to trust. */
export function neutralF3(x: Float32Array, rate: number): number | null {
  if (qualityProblem(x, rate)) return null;
  const f3 = formantTrack(x, rate)
    .filter((f) => f.level > 0.4)
    .map((f) => f.f3);
  if (f3.length < 10) return null;
  const mid = median(f3);
  const steady = percentile(f3, 0.8) - percentile(f3, 0.2);
  if (steady > mid * 0.12 || mid < 2000 || mid > 4400) return null;
  return mid;
}

/** Hiss pitch of a held "shh", or null if none was heard. */
export function shCentroid(x: Float32Array, rate: number): number | null {
  if (qualityProblem(x, rate) || rate < MIN_S_RATE) return null;
  const f = friction(x, rate);
  return f && !f.cutOff && f.centroid > 2500 && f.centroid < 6800 ? f.centroid : null;
}
