import type { Child, Sound } from "./types";

/**
 * Age by which about 90% of US children say each sound correctly, as the last month of the
 * reported band (Crowe & McLeod, 2020). S: 4;0-4;11, R: 5;0-5;11, TH: 6;0-6;11.
 * L uses the review's statement that liquids are acquired by 5;11; check its table before launch.
 */
export const EXPECTED_BY: Record<Sound, number> = { s: 5, l: 6, r: 6, th: 7 };

export type Readiness = "wait" | "practice";

export const readiness = (sound: Sound, age: number): Readiness => (age < EXPECTED_BY[sound] ? "wait" : "practice");

/** Reasons to see a speech-language pathologist before relying on any app. */
export function referralReasons(child: Pick<Child, "age" | "stutters" | "sounds" | "hasTherapist">, flags: Flags): string[] {
  const out: string[] = [];
  if (flags.hardToUnderstand && child.age >= 4)
    out.push("By age 4, people outside the family understand at least half of what nearly all children say.");
  if (flags.lostSkills) out.push("Losing speech or language a child already had needs prompt medical advice.");
  if (flags.hearing) out.push("A hearing check comes first. Children learn sounds by hearing them.");
  if (child.stutters && !child.hasTherapist)
    out.push("Stuttering is best supported by a therapist who knows it well. This app does not treat it.");
  if (flags.painOrStructure) out.push("Pain, trouble swallowing or a cleft palate needs a clinician, not practice drills.");
  return out;
}

export interface Flags {
  hardToUnderstand: boolean;
  lostSkills: boolean;
  hearing: boolean;
  painOrStructure: boolean;
}
export const NO_FLAGS: Flags = { hardToUnderstand: false, lostSkills: false, hearing: false, painOrStructure: false };
