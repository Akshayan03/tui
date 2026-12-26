import { describe, expect, it } from "vitest";
import { seal, unseal } from "../src/logic/backup";
import { sampleState } from "../src/logic/sample";
import { compare, fromCsv, makeStudy, outcome, pack, shuffled, toCsv, unpack, type Heard, type Judged } from "../src/logic/study";
import type { AppState } from "../src/logic/types";

const now = new Date(2026, 11, 26, 18).getTime();
const row = (i: number, who: string, heard: Heard, tui: Judged["tui"]): Judged => ({ who, clip: `c${i}`, child: `kid${i % 3}a`, sound: "r", level: 2, text: "rabbit", heard, tui, score: 0.5 });
/** Each letter is one recording: y clear, n not yet, ? can't tell or not sure. */
const rows = (who: string, heard: string, tui: string) => [...heard].map((h, i) => row(i, who, h === "y" ? "yes" : h === "n" ? "not-yet" : "unsure", tui[i] === "y" ? "yes" : tui[i] === "n" ? "not-yet" : "close"));

describe("comparing Tui with two therapists", () => {
  it("works out agreement and kappa by hand-checked numbers", () => {
    const tui = "yyyyynnnnn";
    const c = compare(rows("A", "yyyyynnnnn", tui), rows("B", "yyyynnnnny", tui));
    expect(c.people).toMatchObject({ same: 8, total: 10, percent: 80 });
    expect(c.people.kappa).toBeCloseTo(0.6);
    expect(c.tuiA.percent).toBe(100);
    expect(c.tuiB.percent).toBe(80);
    expect(c.gap).toBeCloseTo(10);
    expect(c.children).toBe(3);
  });
  it("counts the harmful mistake only where both therapists agree", () => {
    const tui = "yyn?y";
    const c = compare(rows("A", "nnyyn", tui), rows("B", "nyyyn", tui));
    expect(c.passed).toEqual({ n: 2, of: 2 });
    expect(c.missed).toEqual({ n: 1, of: 2 });
    expect(c.asked).toBe(1);
  });
  it("compares all three on the same recordings, leaving out any that someone couldn't judge", () => {
    const tui = "yy?ny";
    const c = compare(rows("A", "y?yny", tui), rows("B", "yyyn?", tui));
    expect([c.people.total, c.tuiA.total, c.tuiB.total]).toEqual([2, 2, 2]);
    expect(c.shared).toBe(5);
  });
  it("claims nothing from nothing", () => {
    expect(compare(rows("A", "yy", "yy"), [])).toMatchObject({ shared: 0, gap: null, people: { percent: null, kappa: null } });
    expect(compare(rows("A", "yy", "yy"), rows("B", "yy", "yy")).people.kappa).toBeNull();
  });
});

describe("what may be said about it", () => {
  /** `kids` children with ten recordings each. The first therapist hears R on even ones; the others differ on the shares given. */
  const study = (kids: number, second: (k: number, i: number) => boolean, tui: (k: number, i: number) => boolean) => {
    const make = (who: string, flip: (k: number, i: number) => boolean) => Array.from({ length: kids * 10 }, (_, n) => {
      const [k, i] = [Math.floor(n / 10), n % 10], truth = i % 2 === 0;
      return { ...row(n, who, truth !== flip(k, i) ? "yes" : "not-yet", truth !== tui(k, i) ? "yes" : "not-yet"), child: `child${k}` };
    });
    return compare(make("A", () => false), make("B", second));
  };
  const tenth = (_: number, i: number) => i === 0, half = (_: number, i: number) => i < 5;
  it("says as often only when it would hold with other children", () => {
    const c = study(12, tenth, tenth);
    expect(outcome(c)).toBe("as-often");
    expect(c.range![0]).toBeGreaterThanOrEqual(-5);
  });
  it("says less often when Tui is clearly behind", () => expect(outcome(study(12, tenth, half))).toBe("less-often"));
  it("won't settle it when a few children carry the difference", () => {
    const c = study(12, tenth, (k, i) => (k < 2 ? i < 6 : i === 0));
    expect(c.gap).toBeLessThan(0);
    expect(outcome(c)).toBe("unclear");
  });
  it("won't say anything from many tries by few children", () => {
    const c = study(4, tenth, tenth);
    expect(c.range).toBeNull();
    expect(outcome(c)).toBe("early");
  });
});

describe("study files", () => {
  it("keeps the sound close enough to hear no difference", () => {
    const x = Float32Array.from({ length: 5000 }, (_, i) => Math.sin(i / 9) * 0.9);
    const y = unpack(pack(x));
    expect(y.length).toBe(x.length);
    expect(Math.max(...x.map((v, i) => Math.abs(v - y[i])))).toBeLessThan(1e-4);
    expect([...unpack(pack(new Float32Array([-2, 2])))]).toEqual([-1, 1]);
  });
  it("holds only recordings Tui scored, under a code and not a name, and survives being locked", async () => {
    const s = sampleState(now) as AppState;
    const trials = s.trials.map((t, i) => ({ ...t, hasClip: i % 2 === 0 }));
    const study = await makeStudy({ ...s, trials }, "abcdef2345", now, async (id) => (id === trials[0].id ? undefined : { samples: new Float32Array(100), rate: 48000 }));
    expect(study.clips.length).toBe(trials.filter((t, i) => t.hasClip && t.engine && i > 0).length);
    expect(JSON.stringify(study)).not.toMatch(/Mika|robots and frogs/);
    expect(await unseal(await seal(study, "blue frog 42"), "blue frog 42")).toEqual(study);
  });
  it("plays each therapist a different order, the same every time they come back", () => {
    const clips = Array.from({ length: 40 }, (_, i) => ({ id: `c${i}` }));
    const ids = (who: string) => shuffled(clips, who).map((c) => c.id).join();
    expect(ids("AB")).toBe(ids("AB"));
    expect(ids("AB")).not.toBe(ids("CD"));
    expect(new Set(shuffled(clips, "AB")).size).toBe(40);
  });
  it("reads its own spreadsheet back, commas, quotes and all", () => {
    const list = [{ ...row(1, "A,B", "yes", "close"), text: 'Say "red", now' }, row(2, "A,B", "unsure", "yes")];
    expect(fromCsv(toCsv(list))).toEqual(list);
    expect(fromCsv(`﻿${toCsv(list)}\r\n`)).toEqual(list);
  });
  it.each(["", "a,b\n1,2", toCsv([]), toCsv([row(1, "A", "yes", "yes")]).replace("rabbit,yes", "rabbit,maybe")])("refuses a file that isn't one: %j", (text) => expect(fromCsv(text)).toBeNull());
});
