import { describe, expect, it } from "vitest";
import { accuracy, activeMinutes, agreement, applyMove, byDay, doneForToday, isBlockDone, moveAfter, showsFeedback } from "../src/logic/chain";
import { CONTENT, hasOneTarget } from "../src/logic/content";
import { NO_FLAGS, readiness, referralReasons } from "../src/logic/norms";
import { SAMPLE_CASES } from "../src/logic/sample";
import { builtInNote, builtInSummary, weeklyStats } from "../src/logic/summaries";
import { triage } from "../src/logic/triage";
import { firstStep, heardAs, inWords, SOUND_GROUPS, wordFor } from "../src/logic/sounds";
import { LEVELS, SOUNDS, type AppState, type Trial } from "../src/logic/types";

const trial = (over: Partial<Trial> = {}): Trial => ({
  id: "x", t: 0, sound: "r", level: 2, text: "rain", verdict: "yes", decidedBy: "engine", ...over,
});

describe("practice rules", () => {
  it("moves up on 3 of 4, down on 1 of 4, stays on 2 of 4", () => {
    expect(moveAfter(["yes", "yes", "yes", "not-yet"])).toBe("up");
    expect(moveAfter(["yes", "yes", "not-yet", "not-yet"])).toBe("stay");
    expect(moveAfter(["yes", "not-yet", "not-yet", "not-yet"])).toBe("down");
  });
  it("never moves a child on undecided trials", () => {
    expect(moveAfter(["close", "close", "close", "close", "close", "close", "not-yet"])).toBe("stay");
    expect(moveAfter(["close", "not-yet", "not-yet"])).toBe("stay");
  });
  it("ends a block at four decisions or seven attempts", () => {
    expect(isBlockDone(["yes", "yes", "close", "yes"])).toBe(false);
    expect(isBlockDone(["yes", "yes", "close", "yes", "yes"])).toBe(true);
    expect(isBlockDone(Array(7).fill("close"))).toBe(true);
  });
  it("keeps levels in range", () => {
    expect(applyMove(4, "up")).toBe(4);
    expect(applyMove(0, "down")).toBe(0);
  });
  it("fades feedback as the level rises", () => {
    const shown = LEVELS.map((l) => [0, 1, 2, 3].filter((i) => showsFeedback(l, i)).length);
    expect(shown).toEqual([4, 4, 3, 2, 2]);
  });
  it("stops the day at the trial cap or the time cap", () => {
    const now = new Date(2026, 5, 1, 12).getTime();
    expect(doneForToday(Array.from({ length: 80 }, (_, i) => trial({ t: now + i })), now)).toBe(true);
    expect(doneForToday(Array.from({ length: 16 }, (_, i) => trial({ t: now + i * 60_000 })), now)).toBe(true);
    expect(doneForToday(Array.from({ length: 10 }, (_, i) => trial({ t: now - 86_400_000 + i })), now)).toBe(false);
  });
  it("does not count a long break as practice", () => {
    expect(activeMinutes([trial({ t: 0 }), trial({ t: 3_600_000 })])).toBeLessThan(1);
  });
  it("hides percentages built on too few tries", () => {
    expect(accuracy([trial(), trial()]).percent).toBeNull();
    expect(accuracy([...Array(6).fill(trial()), trial({ verdict: "not-yet" }), trial({ verdict: "not-yet" }), trial({ verdict: "close" })]).percent).toBe(75);
  });
  it("measures engine agreement only where both decided", () => {
    const e = (verdict: "yes" | "close" | "not-yet") => ({ verdict, score: 0.5 });
    expect(
      agreement([
        trial({ engine: e("yes"), therapist: "yes" }),
        trial({ engine: e("yes"), therapist: "not-yet" }),
        trial({ engine: e("close"), therapist: "yes" }),
        trial({ therapist: "yes" }),
      ]),
    ).toEqual({ same: 1, total: 2 });
  });
});

describe("content", () => {
  it("has the target in every item, and exactly one where the engine scores it", () => {
    const bad: string[] = [];
    for (const s of SOUNDS)
      for (const l of [1, 2, 3, 4] as const) for (const i of CONTENT[s][l]) if (!hasOneTarget(s, i.text)) bad.push(`${s}${l}: ${i.text}`);
    expect(bad).toEqual([]);
  });
  it("rejects items the engine could misjudge", () => {
    for (const t of ["a red robot", "the car is red", "blue ball"]) expect(hasOneTarget("r", t)).toBe(false);
    for (const t of ["fish soup", "six socks", "his nose", "a silly song", "dogs"]) expect(hasOneTarget("s", t)).toBe(false);
  });
  it("has enough words for a varied block at every level above the lone sound", () => {
    for (const s of SOUNDS) for (const l of [1, 2, 3, 4] as const) expect(CONTENT[s][l].length, `${s}${l}`).toBeGreaterThanOrEqual(4);
  });
});

describe("every sound", () => {
  it("covers all 24 English consonants, plus blends, endings and long words", () => {
    expect(SOUNDS).toHaveLength(27);
    expect(new Set(SOUNDS).size).toBe(27);
  });
  it("reads naturally in a sentence", () => {
    expect([inWords("k"), inWords("long"), inWords("dh")]).toEqual(["K", "long words", "TH in “this”"]);
    expect([wordFor("k"), wordFor("long")]).toEqual(["K word", "long word"]);
    expect([firstStep("dh"), firstStep("ends")]).toEqual(["Sound", "Slow-motion"]);
    expect([heardAs("sh"), heardAs("blends")]).toEqual(["a clear SH", "both sounds"]);
  });
  it("can be chosen by a parent exactly once", () => {
    expect(SOUND_GROUPS.flatMap((g) => g.sounds).sort()).toEqual([...SOUNDS].sort());
  });
});

describe("age and referral guidance", () => {
  it("tells families to wait when a sound is still developing", () => {
    expect(readiness("r", 5)).toBe("wait");
    expect(readiness("r", 6)).toBe("practice");
    expect(readiness("s", 4)).toBe("wait");
  });
  it("refers a child who stutters with no therapist", () => {
    const child = { age: 8, needs: ["stutter" as const], sounds: [], hasTherapist: false };
    expect(referralReasons(child, NO_FLAGS)).toHaveLength(1);
    expect(referralReasons({ ...child, hasTherapist: true }, NO_FLAGS)).toHaveLength(0);
  });
});

describe("day by day", () => {
  it("groups tries by day, names the usual level, and leaves out days with too few", () => {
    const at = (day: number, i: number) => new Date(2026, 5, day, 16, i).getTime();
    const many = (day: number, level: 1 | 2, right: number, n = 10) =>
      Array.from({ length: n }, (_, i) => trial({ t: at(day, i), level, verdict: i < right ? "yes" : "not-yet" }));
    const points = byDay([...many(3, 2, 5), ...many(1, 1, 8), ...many(2, 1, 2, 3)]);
    expect(points.map((p) => [p.percent, p.decided, p.level])).toEqual([[80, 10, 1], [50, 10, 2]]);
  });
});

describe("weekly numbers", () => {
  const now = new Date(2026, 5, 20, 12).getTime();
  const DAY = 86_400_000;
  const set = (daysAgo: number, level: 1 | 2 | 3, right: number, n = 10) =>
    Array.from({ length: n }, (_, i) => trial({ t: now - daysAgo * DAY + i * 1000, level, verdict: i < right ? "yes" : "not-yet" }));
  const state = (trials: Trial[], r: 2 | 3) =>
    ({ child: { nickname: "Secretname", age: 8, sounds: ["r"], needs: [], interests: "", hasTherapist: true }, trials, talks: [], levels: { r, s: 0, l: 0, th: 0 } }) as unknown as AppState;

  it("compares like with like: only the current level counts toward accuracy", () => {
    const s = weeklyStats(state([...set(9, 2, 5), ...set(3, 2, 9), ...set(1, 3, 4)], 3), now).sounds[0];
    expect(s).toMatchObject({ level: "Phrase", weekTries: 20, tries: 10, percent: 40, previousPercent: null });
    expect(weeklyStats(state([...set(9, 2, 5), ...set(3, 2, 9)], 2), now).sounds[0]).toMatchObject({ percent: 90, previousPercent: 50 });
  });
  it("never includes the nickname", () => {
    const s = weeklyStats(state(set(1, 2, 9), 2), now);
    expect(JSON.stringify(s) + builtInSummary(s) + builtInNote(s)).not.toContain("Secretname");
  });
  it("says so plainly when there is too little to judge, or nothing at all", () => {
    expect(builtInSummary(weeklyStats(state(set(1, 2, 2, 3), 2), now))).toContain("too few tries");
    expect(builtInSummary(weeklyStats(state([], 2), now))).toContain("No practice this week. That is fine.");
  });
});

describe("caseload order", () => {
  const base = SAMPLE_CASES[1];
  it("puts a safety concern above everything, then children who stopped or are stuck", () => {
    expect(triage(base, true).rank).toBe(0);
    expect(triage({ ...base, daysSince: 9 }).label).toBe("Gone quiet");
    expect(SAMPLE_CASES.map((c) => triage(c).label)).toEqual(["Gone quiet", "Ready to move", "Stuck", "On track", "On track"]);
  });
});
