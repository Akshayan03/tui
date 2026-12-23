import { EE, glide, hiss, join, NEUTRAL, OH, R, RATE, silence, vowel, W, type Mouth } from "../engine/synth";
import { neutralF3, shCentroid, type VoiceProfile } from "../engine/score";

/** A pretend seven-year-old, so the live picture can be shown without a microphone or a real child. */
const SCALE = 1.3;
const PITCH = 270;
const ROOM = 0.25;

const syllable = (from: Mouth, to: Mouth) =>
  join(silence(ROOM), glide([{ at: 0, mouth: from }, { at: 0.42, mouth: from }, { at: 0.62, mouth: to }], PITCH, 0.95, SCALE), silence(0.1));

/** The same syllable said clearly, and with W for R. Every one of these goes through the real scoring. */
export const demoSay = (text: string, clear: boolean): { samples: Float32Array; rate: number; spelled: string } => {
  const to = /ee|ay|ye/.test(text) ? EE : OH;
  return { samples: syllable(clear ? R : W, to), rate: RATE, spelled: clear ? text : text.replace(/^r+/, "w") };
};

let profile: VoiceProfile | null = null;
/** The same warm-up a child does, done by the computer voice. */
export function demoVoice(): VoiceProfile {
  return (profile ??= {
    refF3: neutralF3(join(silence(0.2), vowel(NEUTRAL, PITCH, 0.8, SCALE), silence(0.2)), RATE)!,
    shCentroid: shCentroid(join(silence(0.2), hiss(3800, 1500, 0.6, 0.3), silence(0.2)), RATE),
    sampleRate: RATE,
    demo: true,
  });
}

export interface DemoStep {
  id: string;
  /** Where it happens. */
  view: string;
  title: string;
  say: string;
}

/** The two-minute path. docs and deliver/DEMO.md follow the same order. */
export const DEMO_STEPS: DemoStep[] = [
  { id: "home", view: "home", title: "Meet Mika", say: "Mika is 7 and says “wabbit”. Mika’s therapist set today’s homework." },
  { id: "practice", view: "practice/r", title: "See your R", say: "Play the W one, then the R one. The cloud only drops for a real R." },
  { id: "guess", view: "guess/k", title: "Guess Game", say: "Tui can’t judge every sound. A grown-up who can’t see the word can." },
  { id: "tree", view: "tree", title: "Rewards", say: "A finished round opens a flower. They never fall, so a sick day costs nothing." },
  { id: "family", view: "family", title: "What parents see", say: "Plain words, a path and the week. No diagnosis, no score out of 100." },
  { id: "therapist", view: "therapist", title: "What therapists see", say: "Who needs a decision first, and next week’s homework in under a minute." },
];
