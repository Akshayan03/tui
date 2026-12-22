import { expect, it, vi } from "vitest";
import { sampleState } from "../src/logic/sample";
import { SOUNDS } from "../src/logic/types";

it("opens data saved before Tui covered more than four sounds and stuttering", async () => {
  const { needs: _, ...child } = sampleState(Date.now()).child!;
  const old = { ...sampleState(Date.now()), version: 1, child: { ...child, stutters: true }, levels: { r: 2, s: 3, l: 0, th: 0 }, myWords: undefined,
    checks: [{ id: "c1", at: Date.now(), words: [], plan: { focus: [], later: [], refer: [], goals: [], stutter: true, recheck: Date.now() } }] };
  vi.stubGlobal("localStorage", { getItem: (k: string) => (k === "hoomi-v1" ? JSON.stringify(old) : null), setItem() {}, removeItem() {} });
  vi.resetModules();
  const s = (await import("../src/logic/store")).getState();
  expect(s.child!.needs).toEqual(["stutter"]);
  expect(Object.keys(s.levels).sort()).toEqual([...SOUNDS].sort());
  expect(s.levels.s).toBe(3);
  expect(s.myWords).toEqual([]);
  expect(s.checks[0].plan.needs).toEqual(["stutter"]);
});
