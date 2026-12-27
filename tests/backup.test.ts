import { beforeEach, describe, expect, it, vi } from "vitest";

const box = new Map<string, string>();
let room = Infinity;
vi.stubGlobal("localStorage", {
  getItem: (k: string) => box.get(k) ?? null, removeItem: (k: string) => void box.delete(k),
  setItem: (k: string, v: string) => { if (v.length > room) throw new DOMException("full", "QuotaExceededError"); box.set(k, v); },
});

const { BackupError, lastBackup, noteBackup, seal, unseal } = await import("../src/logic/backup");
const load = await import("../src/logic/caseload");
const { keepKind } = await import("../src/logic/keep");
const { sampleState } = await import("../src/logic/sample");
const share = await import("../src/logic/share");
const { getState, restore, update } = await import("../src/logic/store");

const now = new Date(2026, 11, 26, 18).getTime();
const PASSWORD = "blue frog 42";
const why = (p: Promise<unknown>) => p.then(() => "opened", (e) => (e instanceof BackupError ? e.reason : String(e)));
const family = () => ({ kind: "family" as const, t: now, state: { ...getState(), ...sampleState(now) } });
const report = (t: number) => ({ ...share.makeReport({ ...getState(), ...sampleState(now) }, "abcdef2345", now), t });
const homework = (t: number) => ({ v: 1 as const, id: "abcdef2345", t, sounds: [{ s: "r" as const, l: 1 as const, w: [] }], rounds: 3, days: 3, hold: false, note: "" });

beforeEach(() => { room = Infinity; load.getCases().forEach((c) => load.removeCase(c.id)); });

describe("a family's backup", () => {
  it("comes back whole with the right password", async () => {
    const f = family();
    const back = await unseal(await seal(f, PASSWORD), PASSWORD);
    expect(back).toEqual(JSON.parse(JSON.stringify(f)));
  });
  it("shows nothing readable in the file", async () => {
    const file = await seal(family(), PASSWORD);
    for (const secret of ["Mika", "robots", "rabbit", "child", "trials", PASSWORD]) expect(file).not.toContain(secret);
    const data = Buffer.from(JSON.parse(file).data, "base64").toString("latin1");
    expect(data).not.toContain("Mika");
  });
  it("is locked differently every time, even with the same password", async () => {
    const [a, b] = [JSON.parse(await seal(family(), PASSWORD)), JSON.parse(await seal(family(), PASSWORD))];
    expect(a.salt).not.toBe(b.salt);
    expect(a.data).not.toBe(b.data);
  });
  it("says why it won't open", async () => {
    const file = await seal(family(), PASSWORD);
    const box = JSON.parse(file);
    expect(await why(unseal(file, "blue frog 43"))).toBe("wrong-password");
    expect(await why(unseal(JSON.stringify({ ...box, data: `AAAA${box.data.slice(4)}` }), PASSWORD))).toBe("wrong-password");
    expect(await why(unseal("hello", PASSWORD))).toBe("not-a-backup");
    expect(await why(unseal(JSON.stringify({ a: 1 }), PASSWORD))).toBe("not-a-backup");
    const broken = { kind: "family", t: now, state: { ...family().state, trials: "lots" } } as never;
    expect(await why(unseal(await seal(broken, PASSWORD), PASSWORD))).toBe("not-a-backup");
  });
  it("asks for a new warm-up and doesn't promise recordings it doesn't have", () => {
    const f = family();
    restore([{ ...f.state, trials: f.state.trials.map((t) => ({ ...t, hasClip: true })) }]);
    expect(getState().child?.nickname).toBe("Mika");
    expect(getState().trials.length).toBe(f.state.trials.length);
    expect(getState().voice).toBeNull();
    expect(getState().trials.some((t) => t.hasClip)).toBe(false);
  });
});

describe("a therapist's backup", () => {
  const one = (change = {}) => ({ id: "abcdef2345", label: "JB", age: 7, addedAt: now, homework: homework(now), reports: [report(now)], notes: [], ...change });
  it("adds to what is here without losing either side, however often it is opened", async () => {
    load.addCase(one({ homework: homework(now - 5000), reports: [report(now - 1000)] }));
    load.addCase(one({ id: "zzzzzz", label: "NEW", homework: null, reports: [] }));
    const back = await unseal(await seal({ kind: "caseload", t: now, cases: [one(), one({ id: "yyyyyy", label: "OLD" })] }, PASSWORD), PASSWORD);
    if (back.kind !== "caseload") throw new Error("wrong kind");
    load.mergeCases(back.cases);
    load.mergeCases(back.cases);
    expect(load.getCases().map((c) => c.label)).toEqual(["JB", "NEW", "OLD"]);
    expect(load.getCases()[0].reports.map((r) => r.t)).toEqual([now - 1000, now]);
    expect(load.getCases()[0].homework?.t).toBe(now);
  });
  it("remembers when each kind was last saved", () => {
    noteBackup("caseload", 5);
    noteBackup("family", 7);
    expect([lastBackup("caseload"), lastBackup("family")]).toEqual([5, 7]);
  });
});

it("makes room by dropping the oldest practice when the device is full, and keeps saving", () => {
  const trial = (id: string, t: number) => ({ id, t, sound: "r" as const, level: 1 as const, text: "ree", verdict: "yes" as const, decidedBy: "engine" as const });
  update(() => ({ trials: [] }));
  room = JSON.stringify(getState()).length + 800;
  update(() => ({ trials: [...Array.from({ length: 20 }, (_, i) => trial(`old${i}`, Date.now() - 200 * 86_400_000)), trial("new", Date.now())] }));
  expect(getState().trials.map((t) => t.id)).toEqual(["new"]);
  expect(box.get("hoomi-v1")).toContain('"new"');
});

it("finds homework inside a pasted message", () => {
  const link = share.homeworkLink(homework(now), "https://tui.test");
  expect(share.findHomework(`This week: ${link} thanks!`)).toBe(link.split("=")[1]);
  expect(share.findHomework(link.slice(0, -20))).toBeNull();
  expect(share.findHomework("hello")).toBeNull();
});

describe("who is told how to keep Tui", () => {
  const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
  const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
  it.each([
    ["an iPad, which calls itself a Mac", { ua: IPAD, touch: 5 }, "ios"], ["Safari on a Mac", { ua: IPAD, touch: 0 }, "mac-safari"],
    ["the home screen app", { ua: IPAD, touch: 5, standalone: true }, null], ["Chrome with nothing to offer", { ua: CHROME, touch: 0 }, null],
    ["Chrome that can install", { ua: CHROME, touch: 0, prompt: true }, "prompt"],
  ])("%s", (_n, d, want) => expect(keepKind({ standalone: false, prompt: false, ...d })).toBe(want));
});
