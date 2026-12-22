import type { CaseRow } from "./sample";
import { SOUND_LABEL } from "./types";

export interface Triage {
  rank: number;
  label: string;
  why: string;
}

/** Puts the children who need a clinician's decision first. Rules, not AI, so the order can be explained. */
export function triage(c: CaseRow, hasConcern = false): Triage {
  if (hasConcern) return { rank: 0, label: "Read now", why: "Something said in Talk Time needs a person" };
  if (c.daysSince === null) return { rank: 3, label: "Not started", why: "No practice recorded yet" };
  if (c.daysSince >= 7) return { rank: 1, label: "Gone quiet", why: `No practice for ${c.daysSince} days` };
  const judged = c.stats.sounds.filter((s) => s.percent !== null);
  const ready = judged.find((s) => s.percent! >= 80);
  if (ready) return { rank: 2, label: "Ready to move", why: `${ready.percent}% on ${ready.level.toLowerCase()}s with ${SOUND_LABEL[ready.sound]}` };
  const stuck = judged.find((s) => s.previousPercent !== null && s.percent! < 60 && s.percent! - s.previousPercent < 4);
  if (stuck) return { rank: 1, label: "Stuck", why: `${SOUND_LABEL[stuck.sound]} at ${stuck.percent}%, was ${stuck.previousPercent}%` };
  return { rank: 4, label: "On track", why: judged.length ? "Steady or improving" : "Too few tries to judge" };
}
