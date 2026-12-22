import { describe, expect, it } from "vitest";
import { PlanRequest } from "../src/logic/api";
import { agreement, buildPlan, builtInPlanText, combine, findPatterns, PATTERNS, planFacts, SENTENCES, suggest, swap, TALK_GOALS, type CheckedWord, type PatternId, type TalkAnswers } from "../src/logic/check";
import { activitiesFor, ladderFor, NEED_IDS, NEEDS } from "../src/logic/needs";
import { hasOneTarget } from "../src/logic/content";
import { SCENARIOS } from "../src/logic/scenarios";
import type { Child } from "../src/logic/types";

const child = (over: Partial<Child> = {}): Child => ({ nickname: "Zed", age: 7, sounds: [], needs: [], interests: "trains", hasTherapist: false, ...over });
const talk = (over: Partial<TalkAnswers> = {}): TalkAnswers => ({ understood: "most", goals: [], otherLanguage: false, ...over });
/** Every word clear, except the ones named. */
const words = (heard: Record<string, string> = {}): CheckedWord[] =>
  SENTENCES.flatMap((s) => s.targets.map((t) => ({ sentence: s.id, word: t.word, suggested: null, heard: heard[t.word] ?? "clear" })));

describe("check sentences", () => {
  it("gives every pattern at least two chances", () => {
    for (const p of Object.keys(PATTERNS) as PatternId[])
      expect(SENTENCES.flatMap((s) => s.targets).filter((t) => [...t.variants, ...(t.ear ?? [])].some((v) => v.pattern === p)).length, p).toBeGreaterThanOrEqual(2);
  });
  it("names words that are really in the sentence, and changes only them", () => {
    for (const s of SENTENCES) for (const t of s.targets) for (const v of t.variants) {
      const changed = swap(s.text, t.word, v.heard);
      expect(changed).not.toBe(s.text);
      expect(changed.split(" ").filter((w, i) => w !== s.text.split(" ")[i])).toHaveLength(1);
    }
  });
  it("only measures R or S where there is exactly one", () => {
    for (const s of SENTENCES) if (s.engine) expect(hasOneTarget(s.engine, s.text), s.text).toBe(true);
  });
  it("matches every goal to a real scene", () => {
    for (const g of TALK_GOALS) expect(SCENARIOS.some((s) => s.id === g.scene)).toBe(true);
  });
});

describe("suggestions", () => {
  const sock = SENTENCES.find((s) => s.id === "sock")!.targets[0];
  const [lisp, stop] = sock.variants;
  it("picks the variant furthest past its own cut-off, and admits when it is near one", () => {
    expect(suggest(sock, [lisp.cut - 5, stop.cut + 5])).toBe("tock");
    expect(suggest(sock, [lisp.cut - 5, stop.cut - 5])).toBe("clear");
    expect(suggest(sock, [lisp.cut + 0.5, stop.cut - 5])).toBe("unsure");
  });
  it("never lets one tool overrule the other", () => {
    expect(combine("wabbit", "yes")).toBe("unsure");
    expect(combine("clear", "not-yet")).toBe("unsure");
    expect(combine("wabbit", "not-yet")).toBe("wabbit");
    expect(combine("clear", null)).toBe("clear");
  });
});

describe("agreement", () => {
  it("counts only words the software flagged and a person judged", () => {
    const w = words({ rabbit: "wabbit" }).map((x) => ({ ...x, suggested: x.word === "rabbit" ? "wabbit" : x.word === "robot" ? "wobot" : x.word === "sock" ? "unsure" : "clear" }));
    expect(agreement(w)).toEqual({ flagged: 2, same: 1 });
  });
});

describe("patterns and plan", () => {
  it("calls it a pattern only when it happens twice", () => {
    expect(findPatterns(words({ rabbit: "wabbit" }))[0].status).toBe("once");
    expect(findPatterns(words({ rabbit: "wabbit", robot: "wobot" }))[0]).toMatchObject({ pattern: "glide-r", status: "pattern" });
  });
  it("ignores 'something else' and 'can't tell'", () => {
    expect(findPatterns(words({ rabbit: "other", robot: "unsure" }))).toEqual([]);
  });
  it("starts with the sound alone if nothing was clear, and with words if some were", () => {
    expect(buildPlan(child(), words({ rabbit: "wabbit", robot: "wobot" }), talk(), 0).focus).toMatchObject([{ sound: "r", level: 0 }]);
    expect(buildPlan(child(), words({ Look: "Wook", leaf: "weaf" }), talk(), 0).focus).toMatchObject([{ sound: "l", level: 2 }]);
  });
  it("does not count a word nobody could judge as clear", () => {
    expect(buildPlan(child({ sounds: ["r"] }), words({ rabbit: "wabbit", robot: "unsure" }), talk(), 0).focus).toMatchObject([{ sound: "r", level: 0 }]);
  });
  it("leaves words nobody heard out of the count", () => {
    expect(buildPlan(child({ sounds: ["r"] }), words({ rabbit: "wabbit", robot: "unsure" }), talk(), 0).focus[0].why).toContain("1 of 1 word (");
  });
  it("needs two changed words, or one plus a worry the family already had", () => {
    const w = words({ rabbit: "wabbit" });
    expect(buildPlan(child(), w, talk(), 0).focus).toEqual([]);
    expect(buildPlan(child({ sounds: ["r"] }), w, talk(), 0).focus).toMatchObject([{ sound: "r", level: 2 }]);
  });
  it("sends a sound it cannot name to a therapist, and answers a worry that did not show up", () => {
    const plan = buildPlan(child({ sounds: ["s"] }), words({ sock: "other", soup: "other" }), talk(), 0);
    expect(plan.refer.join()).toContain("sock, soup");
    expect(buildPlan(child({ sounds: ["l"] }), words(), talk(), 0).later).toMatchObject([{ sound: "l" }]);
  });
  it("waits on a sound that is still ordinary at that age, unless a therapist is involved", () => {
    const w = words({ rabbit: "wabbit", robot: "wobot" });
    const young = buildPlan(child({ age: 4 }), w, talk(), 0);
    expect(young.focus).toEqual([]);
    expect(young.later[0].sound).toBe("r");
    expect(buildPlan(child({ age: 4, hasTherapist: true }), w, talk(), 0).focus[0].sound).toBe("r");
  });
  it("practices a change it can help with, and still sends an overdue one to a therapist", () => {
    const w = words({ cat: "tat", cup: "tup" });
    const plan = buildPlan(child(), w, talk(), 0);
    expect(plan.focus).toMatchObject([{ sound: "k" }]);
    expect(plan.refer.join()).toContain("K comes out as T");
    expect(buildPlan(child({ hasTherapist: true }), w, talk(), 0).refer).toEqual([]);
  });
  it("never drills a change that isn't part of ordinary learning, unless a therapist is involved", () => {
    const back = words({ Ten: "Ken", tub: "cub" });
    const alone = buildPlan(child(), back, talk(), 0);
    expect(alone.focus).toEqual([]);
    expect(alone.refer.join()).toContain("other way round");
    expect(buildPlan(child({ hasTherapist: true }), back, talk(), 0).focus).toMatchObject([{ sound: "t" }]);
    for (const heard of [{ sock: "slushy", soup: "slushy" }, { Mom: "Bob", nest: "dest" }] as Record<string, string>[]) {
      const plan = buildPlan(child({ hasTherapist: true }), words(heard), talk(), 0);
      expect(plan.focus).toEqual([]);
      expect(plan.refer).toHaveLength(1);
    }
  });
  it("starts with the family's worry, then whatever is most overdue", () => {
    const w = words({ rabbit: "wabbit", robot: "wobot", cat: "tat", cup: "tup", sheep: "seep", shoe: "sue" });
    expect(buildPlan(child(), w, talk(), 0).focus.map((f) => f.sound)).toEqual(["k", "sh"]);
    expect(buildPlan(child({ sounds: ["r"] }), w, talk(), 0).focus.map((f) => f.sound)).toEqual(["r", "k"]);
  });
  it("lists one sound once, even when it changes in two ways", () => {
    const plan = buildPlan(child({ sounds: ["s"] }), words({ sock: "thock", soup: "toup" }), talk(), 0);
    expect(plan.focus.map((f) => f.sound)).toEqual(["s"]);
  });
  it("says how much was not heard when a child stops halfway", () => {
    const half = words().map((w) => (SENTENCES.findIndex((s) => s.id === w.sentence) < 12 ? w : { ...w, heard: "unsure" }));
    expect(buildPlan(child(), words(), talk(), 0).unheard).toBe(0);
    expect(buildPlan(child(), half, talk(), 0).unheard).toBeGreaterThan(5);
  });
  it("does not call a dialect feature an error", () => {
    const w = words({ think: "fink", thumb: "fum", dog: "daw", big: "bi" });
    const plan = buildPlan(child({ age: 9 }), w, talk({ otherLanguage: true }), 0);
    expect(plan.dialect.sort()).toEqual(["final", "th-f"]);
    expect(plan.focus).toEqual([]);
    expect(plan.refer).toEqual([]);
  });
  it("never gives more than two sounds at once", () => {
    const plan = buildPlan(child({ age: 9 }), words({ rabbit: "wabbit", robot: "wobot", sock: "thock", soup: "thoup", think: "fink", thumb: "fum" }), talk(), 0);
    expect(plan.focus).toHaveLength(2);
    expect(plan.later).toHaveLength(1);
  });
  it("refers a child others cannot understand, and a child who stutters", () => {
    expect(buildPlan(child(), words(), talk({ understood: "half" }), 0).refer).toHaveLength(1);
    expect(buildPlan(child({ age: 4 }), words(), talk({ understood: "half" }), 0).refer).toEqual([]);
    expect(buildPlan(child({ age: 4 }), words(), talk({ understood: "little" }), 0).refer).toHaveLength(1);
    expect(buildPlan(child({ needs: ["stutter"] }), words(), talk(), 0).refer.join()).toContain("Stuttering");
  });
  it("still gives a child with clear speech something to do", () => {
    const plan = buildPlan(child(), words(), talk({ goals: ["join"] }), 0);
    expect(plan.scenes).toEqual(["join-game"]);
    expect(builtInPlanText(child(), plan).home).toHaveLength(3);
  });
  it("sends the AI facts that fit its limits, without the nickname", () => {
    const w = words({ rabbit: "wabbit", robot: "wobot", think: "fink", thumb: "fum", cat: "tat", get: "det", spoon: "poon", snow: "no", big: "bi", dog: "daw", sheep: "seep", shoe: "sue" });
    const t = talk({ goals: TALK_GOALS.map((g) => g.id) });
    const c = child({ interests: "x".repeat(300) });
    const facts = planFacts(c, { words: w, talk: t, plan: buildPlan(c, w, t, 0) });
    expect(PlanRequest.safeParse(facts).error).toBeUndefined();
    expect(JSON.stringify(facts)).not.toContain("Zed");
  });
});

describe("beyond single sounds", () => {
  it("sends every one of them to a professional when no therapist is involved", () => {
    for (const n of NEED_IDS) expect(buildPlan(child({ needs: [n] }), words(), talk(), 0).refer, n).toEqual([NEEDS[n].see]);
  });
  it("still asks for a doctor's look at voice and nasal speech when a therapist is involved", () => {
    const asked = NEED_IDS.filter((n) => buildPlan(child({ needs: [n], hasTherapist: true }), words(), talk(), 0).refer.length);
    expect(asked).toEqual(["voice", "nasal"]);
  });
  it("keeps movement practice shut until a therapist is involved", () => {
    expect(activitiesFor(["apraxia", "weak"], false)).toEqual([]);
    expect(activitiesFor(["apraxia"], true)).toContain("together");
  });
  it("offers nothing for nasal speech, which practice can't fix", () => {
    expect(activitiesFor(["nasal"], true)).toEqual([]);
  });
  it("starts a child who can't yet speak to others with steps that need no voice, and never mentions a stutter they don't have", () => {
    expect(ladderFor(["quiet"])[0].text).toContain("Wave");
    expect(JSON.stringify(ladderFor(["quiet"]))).not.toContain("stutter");
    expect(JSON.stringify(ladderFor(["stutter"]))).toContain("stutter");
  });
});
