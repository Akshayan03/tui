import { beforeEach, describe, expect, it, vi } from "vitest";

const box = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });

const share = await import("../src/logic/share");
const { hasOneTarget } = await import("../src/logic/content");
const { sampleState, sampleCases } = await import("../src/logic/sample");
const { getState, isSample, startDemo, update } = await import("../src/logic/store");
const { THEMES, themeWords, themesFor } = await import("../src/logic/themes");
const { SOUNDS } = await import("../src/logic/types");
const load = await import("../src/logic/caseload");
const { triage } = await import("../src/logic/triage");
import type { Homework, Report } from "../src/logic/share";

const now = new Date(2026, 11, 22, 18).getTime();
const homework: Homework = { v: 1, id: "abcdef2345", t: now, sounds: [{ s: "r", l: 2, w: ["robot", "a big robot", "The robot can jump."] }, { s: "k", l: 0, w: [] }], rounds: 3, days: 3, hold: true, note: "Loved your “frog” story! 🐸" };
const full = () => ({ ...getState(), ...sampleState(now) });
const codeOf = (link: string) => link.split("=")[1];

describe("links between a therapist and a family", () => {
  it("carries homework there and back, with any characters in it", () => {
    const link = share.homeworkLink(homework, "https://tui.test");
    expect(link).toMatch(/^https:\/\/tui\.test\/#homework=[\w-]+$/);
    expect(share.readHomework(codeOf(link))).toEqual(homework);
  });
  it("carries a report there and back, and finds it inside a pasted message", () => {
    const r = share.makeReport(full(), "abcdef2345", now);
    const link = share.reportLink(r, "https://tui.test");
    expect(share.readReport(codeOf(link))).toEqual(r);
    expect(share.findReport(`Hi! Here it is: ${link} See you Tuesday`)).toEqual(r);
    expect(share.findReport("no link here")).toBeNull();
  });
  it("keeps everything after the #, which browsers never send to a server", () => {
    for (const link of [share.homeworkLink(homework, "https://tui.test"), share.reportLink(share.makeReport(full(), "abcdef2345", now), "https://tui.test")]) {
      const url = new URL(link);
      expect([url.pathname, url.search]).toEqual(["/", ""]);
    }
  });
  it("puts no nickname, interests, age, worrying words or recordings in a report", () => {
    const s = { ...full(), talks: [{ id: "t", t: now, scenario: "ice-cream", childTurns: 1, concern: "he hits me" }] };
    const text = JSON.stringify(share.makeReport(s, "abcdef2345", now));
    for (const secret of ["Mika", "robots", "hits", "concern", "clip", "age"]) expect(text).not.toContain(secret);
  });
  it("fits in a code a phone can scan", () => {
    const long: Homework = { ...homework, note: "x".repeat(160), sounds: (["r", "s", "k"] as const).map((s) => ({ s, l: 2, w: Array.from({ length: 12 }, (_, i) => `rabbit${i}`) })) };
    expect(share.homeworkLink(long, "https://tuispeech.example").length).toBeLessThan(2953);
    expect(share.reportLink(share.makeReport(full(), "abcdef2345", now), "https://tuispeech.example").length).toBeLessThan(2953);
  });
  it.each([
    ["junk", "%%%"], ["an empty code", ""], ["not JSON", btoa("hello")], ["a huge code", "a".repeat(9000)],
    ["a sound that doesn't exist", btoa(JSON.stringify({ ...homework, note: "", sounds: [{ s: "qq", l: 1, w: [] }] })).replace(/=+$/, "")],
    ["a level past the end", btoa(JSON.stringify({ ...homework, note: "", sounds: [{ s: "r", l: 9, w: [] }] })).replace(/=+$/, "")],
    ["an endless message", btoa(JSON.stringify({ ...homework, note: "x".repeat(400) })).replace(/=+$/, "")],
  ])("refuses %s", (_name, code) => expect(share.readHomework(code)).toBeNull());
  it("keeps the same calendar day in another time zone", () => {
    const midnight = new Date(2026, 11, 22).getTime();
    const s = { ...full(), trials: Array.from({ length: 10 }, (_, i) => ({ id: `${i}`, t: midnight + 3_600_000 + i, sound: "r" as const, level: 1 as const, text: "ree", verdict: "yes" as const, decidedBy: "grown-up" as const })) };
    const [pt] = share.pointsFrom(share.makeReport(s, "abcdef2345", now).sounds[0].pts);
    expect(new Date(pt.day).toDateString()).toBe(new Date(midnight).toDateString());
  });
});

describe("using homework", () => {
  it("sets the sounds, levels, message and words, and keeps practice so far", () => {
    const before = full();
    const after = { ...before, ...share.applyHomework(before, homework) };
    expect(after.child).toMatchObject({ sounds: ["r", "k"], hasTherapist: true, nickname: "Mika" });
    expect(after.levels).toMatchObject({ r: 2, k: 0 });
    expect(after.packs.map((p) => [p.sound, p.level, p.items[0].text])).toEqual([["r", 2, "robot"], ["r", 3, "a big robot"], ["r", 4, "The robot can jump."]]);
    expect(after.trials).toBe(before.trials);
    expect(after.therapistMessage).toBe(homework.note);
  });
  it("replaces last week's homework words but not words a therapist added another way", () => {
    const mine = { sound: "r" as const, level: 2 as const, items: [{ text: "rover" }] };
    const once = { ...full(), packs: [mine], ...{} };
    const first = { ...once, ...share.applyHomework(once, homework) };
    const second = share.applyHomework(first, { ...homework, sounds: [{ s: "r", l: 2, w: ["rocket"] }] });
    expect(second.packs!.flatMap((p) => p.items.map((i) => i.text))).toEqual(["rover", "rocket"]);
  });
  it("sorts typed words and explains the ones it can't use", () => {
    const out = share.sortWords("r", "robot, red rocket, robot,\n banana ,  rain ");
    expect(out.good).toEqual(["robot", "rain"]);
    expect(out.bad.map((b) => b.text)).toEqual(["red rocket", "banana"]);
    expect(share.sortWords("k", "cat, kick, moon").good).toEqual(["cat", "kick"]);
    expect(share.sortWords("k", Array.from({ length: 20 }, (_, i) => `cat${"a".repeat(i)}`).join(",")).good).toHaveLength(16);
  });
});

describe("words by interest, without AI", () => {
  it("holds only words the app can practice with", () => {
    const bad = THEMES.flatMap((t) => SOUNDS.flatMap((s) => themeWords(t, s).filter((w) => !hasOneTarget(s, w)).map((w) => `${t} ${s}: ${w}`)));
    expect(bad).toEqual([]);
  });
  it("has something for every sound children most often need", () => {
    for (const s of ["r", "s", "l", "th", "sh", "ch", "k", "g", "f", "v", "blends", "ends", "long"] as const) expect(themesFor(s).length, s).toBeGreaterThanOrEqual(5);
  });
});

describe("a therapist's caseload", () => {
  const report = (over: Partial<Report> = {}, p: number | null = 85): Report => ({ v: 1, id: "abcdef2345", t: now, days: 3, minutes: 20, talks: 1, sounds: [{ s: "r", l: 2, w: 60, n: 60, d: 50, p, q: 60, self: null, pts: [], g: [3, 5] }], ...over });
  beforeEach(() => load.getCases().forEach((c) => load.removeCase(c.id)));

  it("files a report under its child once, and refuses one that belongs to nobody", () => {
    load.addCase({ id: "abcdef2345", label: "J.R.", age: 8, addedAt: now, homework: null, reports: [] });
    expect(load.fileReport(report())).toBe(true);
    expect(load.fileReport(report())).toBe(true);
    expect(load.getCases()[0].reports).toHaveLength(1);
    expect(load.fileReport(report({ id: "someoneelse" }))).toBe(false);
  });
  it("sorts the same way as before, from reports alone", () => {
    const at = (r: Report[]) => triage(load.rowFor({ id: "abcdef2345", label: "J", age: 8, addedAt: now, homework, reports: r }, now)).label;
    expect(at([])).toBe("Not started");
    expect(at([report()])).toBe("Ready to move");
    expect(at([report({ days: 0, sounds: [{ ...report().sounds[0], w: 0, p: null }] })])).toBe("Gone quiet");
    expect(at([report({ t: now - 9 * 86_400_000 })])).toBe("Gone quiet");
  });
  it("suggests one step at a time, never past the ends, and says why", () => {
    const next = (p: number | null, l: 0 | 2 | 4 = 2) => load.suggestNext({ id: "a", label: "J", age: 8, addedAt: now, homework: null, reports: [report({ sounds: [{ ...report().sounds[0], l, p }] })] })[0];
    expect(next(85).level).toBe(3);
    expect(next(30).level).toBe(1);
    expect(next(60).level).toBe(2);
    expect(next(null).level).toBe(2);
    expect(next(95, 4).level).toBe(4);
    expect(next(10, 0).level).toBe(0);
    expect(next(85).why).toContain("85%");
  });
  it("shows the invented children in the order the demo promises", () => {
    expect(sampleCases(now).map((c) => triage(load.rowFor(c, now)).label)).toEqual(["Gone quiet", "Ready to move", "Stuck", "On track", "On track"]);
    for (const c of sampleCases(now)) {
      expect(share.HomeworkSchema.safeParse(c.homework).error).toBeUndefined();
      expect(share.ReportSchema.safeParse(c.reports[0]).error).toBeUndefined();
    }
  });
});

describe("the demo", () => {
  it("starts the same way every time and never touches a real child", () => {
    update(() => ({ child: null, trials: [] }));
    expect(startDemo(sampleState(now))).toBe(true);
    expect(isSample(getState())).toBe(true);
    update(() => ({ levels: { ...getState().levels, r: 4 } }));
    expect(startDemo(sampleState(now))).toBe(true);
    expect(getState().levels.r).toBe(1);
    update((s) => ({ child: { ...s.child!, nickname: "Real" }, trials: [] }));
    expect(startDemo(sampleState(now))).toBe(false);
    expect(getState().child!.nickname).toBe("Real");
  });
});
