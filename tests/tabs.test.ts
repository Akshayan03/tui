import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Case } from "../src/logic/caseload";
import type { AppState, Child, Trial } from "../src/logic/types";

/** One browser's storage, shared by every tab. */
const box = new Map<string, string>();
let room = Infinity;
vi.stubGlobal("localStorage", {
  getItem: (k: string) => box.get(k) ?? null, removeItem: (k: string) => void box.delete(k),
  setItem: (k: string, v: string) => { if (v.length > room) throw new DOMException("full", "QuotaExceededError"); box.set(k, v); },
});

/** Loads the app's saved data again, as a second open tab would. */
const tab = async () => {
  vi.resetModules();
  return { store: await import("../src/logic/store"), load: await import("../src/logic/caseload") };
};
const kid = (nickname: string, age = 7): Child => ({ nickname, age, sounds: ["r"], needs: [], interests: "", hasTherapist: false });
const start = (nickname: string, consentAt: number): Partial<AppState> => ({ child: kid(nickname), permissions: { consentAt, keepClips: false, aiTalk: false, aiWriting: false } });
const trial = (id: string, t: number): Trial => ({ id, t, sound: "r", level: 1, text: "ree", verdict: "yes", decidedBy: "engine" });
const one = (label: string): Case => ({ id: `${label.toLowerCase()}abcdef`, label, age: 7, addedAt: 1, homework: null, reports: [] });

beforeEach(() => { box.clear(); room = Infinity; });

describe("two tabs open at once", () => {
  it("keeps a child added to the caseload in the other tab", async () => {
    const a = await tab();
    a.load.addCase(one("AA"));
    const b = await tab();
    b.load.addCase(one("BB"));
    a.load.addCase(one("CC"));
    expect((await tab()).load.getCases().map((c) => c.label)).toEqual(["AA", "BB", "CC"]);
  });
  it("keeps practice saved in the other tab", async () => {
    const a = await tab();
    a.store.beginChild(start("Mika", 1));
    const b = await tab();
    b.store.update((s) => ({ trials: [...s.trials, trial("b", 5)] }));
    a.store.update((s) => ({ trials: [...s.trials, trial("a", 6)] }));
    expect((await tab()).store.getState().trials.map((t) => t.id)).toEqual(["b", "a"]);
  });
  it("doesn't bring back a child deleted in the other tab", async () => {
    const a = await tab();
    a.store.beginChild(start("Mika", 1));
    const b = await tab();
    b.store.deleteChildData();
    a.store.updateTrial("nothing", {});
    expect((await tab()).store.getState().child).toBeNull();
  });
  it("keeps practicing when storage is full, without going back to what was saved", async () => {
    const a = await tab();
    a.store.beginChild(start("Mika", 1));
    room = 0;
    a.store.update((s) => ({ trials: [...s.trials, trial("a", Date.now())] }));
    a.store.update((s) => ({ trials: [...s.trials, trial("b", Date.now())] }));
    expect(a.store.getState().trials).toHaveLength(2);
  });
});

describe("more than one child", () => {
  it("keeps each child's practice apart", async () => {
    const { store } = await tab();
    store.beginChild(start("Mika", 1));
    store.update((s) => ({ trials: [...s.trials, trial("m", 5)], tree: { flowers: 9, day: "", today: 0 } }));
    const mika = store.getState().kid;
    expect(store.beginChild(start("Sam", 2))).toBe(true);
    expect(store.getState()).toMatchObject({ child: { nickname: "Sam" }, trials: [], tree: { flowers: 0 } });
    expect(store.getKids().map((k) => k.child!.nickname)).toEqual(["Mika", "Sam"]);
    expect(store.switchTo(mika)).toBe(true);
    expect(store.getState()).toMatchObject({ child: { nickname: "Mika" }, tree: { flowers: 9 } });
    const again = (await tab()).store;
    expect(again.getState().child!.nickname).toBe("Mika");
    expect(again.getKids().map((k) => k.child!.nickname)).toEqual(["Mika", "Sam"]);
  });
  it("deletes only the child who was asked for", async () => {
    const { store } = await tab();
    store.beginChild(start("Mika", 1));
    store.beginChild(start("Sam", 2));
    store.deleteChildData();
    expect(store.getState().child!.nickname).toBe("Mika");
    expect(store.getKids()).toHaveLength(1);
    store.deleteChildData();
    expect(store.getState().child).toBeNull();
    expect([...box.values()].join("")).not.toMatch(/Mika|Sam/);
  });
  it("loses nobody if the page closes halfway through a switch", async () => {
    const { store } = await tab();
    store.beginChild(start("Mika", 1));
    store.beginChild(start("Sam", 2));
    const others = box.get("tui-others-v1")!;
    const sam = box.get("hoomi-v1")!;
    // Written: both children parked. Not yet written: who is playing.
    box.set("tui-others-v1", `[${others.slice(1, -1)},${sam}]`);
    expect((await tab()).store.getKids().map((k) => k.child!.nickname)).toEqual(["Mika", "Sam"]);
  });
  it("refuses to switch, rather than lose someone, when storage is full", async () => {
    const { store } = await tab();
    store.beginChild(start("Mika", 1));
    store.beginChild(start("Sam", 2));
    const mika = store.getKids()[0].kid;
    room = 10;
    expect(store.switchTo(mika)).toBe(false);
    expect(store.getState().child!.nickname).toBe("Sam");
    room = Infinity;
    expect((await tab()).store.getKids()).toHaveLength(2);
  });
  it("opens a backup beside the others, and replaces only the same child", async () => {
    const { store } = await tab();
    store.beginChild(start("Mika", 1));
    const saved = store.getState();
    store.update((s) => ({ trials: [...s.trials, trial("m", Date.now())] }));
    store.beginChild(start("Sam", 2));
    store.restore([saved]);
    expect(store.getKids().map((k) => [k.child!.nickname, k.trials.length])).toEqual([["Mika", 0], ["Sam", 0]]);
    store.restore([{ ...saved, kid: "", permissions: { ...saved.permissions!, consentAt: 3 }, child: kid("Lee") }]);
    expect(store.getKids().map((k) => k.child!.nickname)).toEqual(["Mika", "Sam", "Lee"]);
    expect(store.getState().child!.nickname).toBe("Lee");
  });
  it("tidies every child's old results, not just the one playing", async () => {
    const { store } = await tab();
    const now = Date.now();
    store.beginChild(start("Mika", 1));
    store.update(() => ({ trials: [trial("old", now - 400 * 86_400_000), { ...trial("clip", now - 40 * 86_400_000), hasClip: true }] }));
    store.beginChild(start("Sam", 2));
    store.tidy(now);
    const mika = store.getKids()[0];
    expect(mika.trials.map((t) => [t.id, t.hasClip])).toEqual([["clip", false]]);
  });
});
