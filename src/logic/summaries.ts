import type { Stats } from "./api";
import { accuracy, activeMinutes, agreement } from "./chain";
import { LEVEL_NAMES, SOUND_LABEL, type AppState, type Sound, type Trial } from "./types";

const DAY = 86_400_000;

/** Numbers only. No nickname, no recordings, no transcripts: this is all the AI ever sees. */
export function weeklyStats(state: AppState, now: number): Stats {
  const recent = state.trials.filter((t) => t.t > now - 7 * DAY);
  const before = state.trials.filter((t) => t.t <= now - 7 * DAY && t.t > now - 14 * DAY);
  const selfAgreement = (ts: Trial[]) => {
    const rated = ts.filter((t) => t.self && t.verdict !== "close");
    if (rated.length < 8) return null;
    return Math.round((100 * rated.filter((t) => (t.self === "yes") === (t.verdict === "yes")).length) / rated.length);
  };
  return {
    age: state.child?.age ?? 7,
    days: new Set(recent.map((t) => new Date(t.t).toDateString())).size,
    minutes: recent.length ? Math.max(1, Math.round(activeMinutes(recent))) : 0,
    sounds: (state.child?.sounds ?? []).map((sound) => {
      // Accuracy is only ever compared within one level. Mixing words with sentences would hide
      // real progress and make every step up look like a setback.
      const level = state.levels[sound];
      const all = recent.filter((t) => t.sound === sound);
      const mine = all.filter((t) => t.level === level);
      const a = accuracy(mine);
      return {
        sound,
        level: LEVEL_NAMES[level],
        weekTries: all.length,
        tries: mine.length,
        decided: a.decided,
        percent: a.percent,
        previousPercent: accuracy(before.filter((t) => t.sound === sound && t.level === level)).percent,
        selfAgreement: selfAgreement(all),
      };
    }),
    talks: state.talks.filter((t) => t.t > now - 7 * DAY).length,
    engineAgreement: agreement(recent),
  };
}

/** Clinicians write a sound between slashes. Blends, endings and long words are not one sound. */
const ipa = (s: Sound) => ({ sh: "/ʃ/", ch: "/tʃ/", j: "/dʒ/", ng: "/ŋ/", th: "/θ/", dh: "/ð/", zh: "/ʒ/", y: "/j/", r: "/ɹ/", blends: "clusters", ends: "final consonants", long: "multisyllabic words" } as Partial<Record<Sound, string>>)[s] ?? `/${s}/`;

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function builtInSummary(s: Stats): string {
  if (s.sounds.every((x) => x.weekTries === 0) && s.talks === 0)
    return "No practice this week. That is fine. A few minutes on two or three days is plenty to start again.";
  const lines = [`Practice on ${plural(s.days, "day")} in the last 7, about ${plural(s.minutes, "minute")} in all.`];
  for (const x of s.sounds) {
    const label = SOUND_LABEL[x.sound];
    if (x.weekTries === 0) continue;
    if (x.percent === null) lines.push(`${label}: now at the ${x.level.toLowerCase()} level. There are too few tries at this level to judge yet.`);
    else {
      const change = x.previousPercent === null ? "" : x.percent > x.previousPercent ? `, up from ${x.previousPercent}%` : x.percent < x.previousPercent ? `, down from ${x.previousPercent}%. Dips are normal` : ", the same as last week";
      lines.push(`${label}: ${x.percent}% on target at the ${x.level.toLowerCase()} level${change}.`);
    }
  }
  lines.push("To try at home: when you hear a clear one in real talk, answer what was said first, then mention that you noticed the sound.");
  return lines.join(" ");
}

export function builtInNote(s: Stats): string {
  const worked = s.sounds.filter((x) => x.weekTries > 0);
  const o = worked.length
    ? worked.map((x) => `${ipa(x.sound)}: ${x.weekTries} productions, ${x.tries} at ${x.level.toLowerCase()} level (current); ${x.percent === null ? "too few decided trials at this level for a percentage" : `${x.percent}% on target across ${x.decided} decided trials at this level`}${x.selfAgreement === null ? "" : `; self-rating matched the outcome on ${x.selfAgreement}%`}.`).join(" ")
    : "No sound practice recorded.";
  const agree = s.engineAgreement.total ? ` Clinician agreed with automated scoring on ${s.engineAgreement.same} of ${s.engineAgreement.total} reviewed trials.` : " No trials reviewed by the clinician yet.";
  const trend = worked.filter((x) => x.percent !== null && x.previousPercent !== null).map((x) => `${ipa(x.sound)} ${x.previousPercent}% to ${x.percent}% week over week at ${x.level.toLowerCase()} level`).join("; ");
  const plan = worked.map((x) => (x.percent !== null && x.percent >= 80 ? `advance ${ipa(x.sound)} beyond ${x.level.toLowerCase()} level` : `continue ${ipa(x.sound)} at ${x.level.toLowerCase()} level`)).join("; ");
  return [
    "S: [Clinician to complete]",
    `O: Home practice on ${plural(s.days, "day")}, ${plural(s.minutes, "minute")}. ${o} R and S were scored by automated acoustic measurement with adult review; everything else by an adult listening.${agree}`,
    `A: ${trend || "Not enough data for a week-over-week comparison"}. [Clinician to confirm]`,
    `P: ${plan ? `Propose: ${plan}.` : "Re-establish home practice routine."}`,
  ].join("\n\n");
}
