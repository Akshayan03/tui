import { NEEDS } from "./needs";
import type { Child, Sound } from "./types";

/**
 * Age by which about 90% of US children say each sound correctly, as the last month of the
 * reported band (Crowe & McLeod, 2020). S: 4;0-4;11, R: 5;0-5;11, TH: 6;0-6;11.
 * We could not open its full table, so other sounds use the latest age its summary gives for their family: plosives,
 * nasals and glides by 3;11, affricates by 4;11, liquids by 5;11, fricatives by 6;11. Published charts agree on F by 4
 * and on V, Z and SH by 5. Blends, endings and long words use ASHA's ages for the matching pattern.
 * Check every number against the original before launch.
 */
export const EXPECTED_BY: Record<Sound, number> = {
  p: 4, b: 4, t: 4, d: 4, k: 4, g: 4, m: 4, n: 4, ng: 4, h: 4, w: 4, y: 4, f: 4,
  v: 5, s: 5, z: 5, sh: 5, ch: 5, j: 5, l: 6, r: 6, th: 7, dh: 7, zh: 7,
  ends: 3, long: 4, blends: 5,
};

export type Readiness = "wait" | "practice";

export const readiness = (sound: Sound, age: number): Readiness => (age < EXPECTED_BY[sound] ? "wait" : "practice");

/** Reasons to see a speech-language pathologist before relying on any app. */
export function referralReasons(child: Pick<Child, "age" | "needs" | "sounds" | "hasTherapist">, flags: Flags): string[] {
  const out: string[] = [];
  if (flags.hardToUnderstand && child.age >= 4)
    out.push("By age 4, people outside the family understand at least half of what nearly all children say.");
  if (flags.lostSkills) out.push("Losing speech or language a child already had needs prompt medical advice.");
  if (flags.hearing) out.push("A hearing check comes first. Children learn sounds by hearing them.");
  for (const n of child.needs) if (NEEDS[n].always || !child.hasTherapist) out.push(NEEDS[n].see);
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
