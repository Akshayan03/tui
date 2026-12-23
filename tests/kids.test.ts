import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Stats } from "../src/logic/api";

const box = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });

const { getNote, getPack, getPlanText, getSummary, nextLine, setAiReady } = await import("../src/logic/client");
const { sayable } = await import("../src/audio/voice");
const { withoutDetails } = await import("../src/logic/redact");
const { concernIn, introFor, SAFE_REPLY, SCENARIOS, unfit } = await import("../src/logic/scenarios");
const { getState, KEEP_DAYS, prune, update } = await import("../src/logic/store");

const DAY = 86_400_000;

describe("what leaves the device", () => {
  it.each([
    ["my name is Maya and I like frogs", "my name is [name] and I like frogs"],
    ["My name is Maya Lopez", "My name is [name]"],
    ["Biscuit wants a cone", "[name] wants a cone"],
    ["call 555 123 4567", "call [number]"],
    ["I live at 12 Oak Tree Lane", "I live at [address]"],
    ["I go to Lincoln Elementary School", "I go to [school]"],
    ["mail me at a.b@c.org", "mail me at [email]"],
    ["I want 2 scoops, I am 7", "I want 2 scoops, I am 7"],
    ["we played at school in the street", "we played at school in the street"],
  ])("%s", (from, to) => expect(withoutDetails(from, "Biscuit")).toBe(to));

  const child = { nickname: "Biscuit", age: 7, sounds: ["r" as const], needs: [], interests: "frogs", hasTherapist: false };
  const req = (text: string) => ({ scenario: SCENARIOS[0].id, age: 7, turns: [{ who: "tui" as const, text: "Hi!" }, { who: "child" as const, text }] });
  const stats: Stats = { age: 7, days: 1, minutes: 5, talks: 0, engineAgreement: { same: 0, total: 0 }, sounds: [] };
  const fetched = vi.fn(async (_url: string, _init: { body: string }) => new Response(JSON.stringify({ reply: "Cup or cone?", concern: null, done: false, source: "ai" })));
  beforeEach(() => {
    fetched.mockClear();
    vi.stubGlobal("fetch", fetched);
    setAiReady(true);
    update(() => ({ child, permissions: { consentAt: 1, keepClips: false, aiTalk: true, aiWriting: false } }));
  });

  it("takes details out of a child's words before sending them", async () => {
    await nextLine(req("Biscuit wants chocolate"));
    expect(fetched).toHaveBeenCalledOnce();
    expect(fetched.mock.calls[0][1].body).toContain("[name] wants chocolate");
    expect(fetched.mock.calls[0][1].body).not.toContain("Biscuit");
  });
  it("sends nothing at all when the server has no AI, even if a parent said yes", async () => {
    setAiReady(false);
    update(() => ({ permissions: { consentAt: 1, keepClips: false, aiTalk: true, aiWriting: true } }));
    expect((await nextLine(req("chocolate"))).source).toBe("built-in");
    expect((await getSummary(stats)).source).toBe("built-in");
    await expect(getPack({ sound: "r", level: 2, interests: "frogs", age: 7 })).rejects.toThrow(/no AI/);
    expect(fetched).not.toHaveBeenCalled();
  });
  it("never sends a worrying message anywhere", async () => {
    const out = await nextLine(req("my uncle hurts me"));
    expect(out).toMatchObject({ reply: SAFE_REPLY, done: true });
    expect(fetched).not.toHaveBeenCalled();
  });
  it("sends nothing the child says when AI may only write for grown-ups", async () => {
    update(() => ({ permissions: { consentAt: 1, keepClips: false, aiTalk: false, aiWriting: true } }));
    expect((await nextLine(req("chocolate"))).source).toBe("built-in");
    expect(fetched).not.toHaveBeenCalled();
    await getSummary(stats);
    expect(fetched.mock.calls.map((c) => c[0])).toEqual(["/api/summary"]);
  });
  it("sends no results when AI may only talk with the child", async () => {
    await getSummary(stats);
    await getNote(stats);
    await getPlanText(child, { words: [], talk: {}, plan: {} } as any).catch(() => {});
    await expect(getPack({ sound: "r", level: 2, interests: "frogs", age: 7 })).rejects.toThrow(/AI writing is off/);
    expect(fetched).not.toHaveBeenCalled();
  });
  it("starts with both AI uses off for data saved under the old single switch", async () => {
    box.set("hoomi-v1", JSON.stringify({ version: 1, child, permissions: { consentAt: 1, keepClips: true, onlineAI: true } }));
    vi.resetModules();
    const fresh = await import("../src/logic/store");
    expect(fresh.getState().permissions).toEqual({ consentAt: 1, keepClips: true, aiTalk: false, aiWriting: false });
  });
});

describe("Tui with children", () => {
  it("says it is a computer before every scene", () => {
    for (const s of SCENARIOS) expect(introFor(s)).toMatch(/computer, not a person/);
  });
  it("says its name as a word, not letters", () => expect(sayable("I am Tui. Tui's ears")).toBe("I am Tooey. Tooey's ears"));
  it("never asks for personal details or claims a relationship in the written scenes", () => {
    for (const line of [...SCENARIOS.flatMap((s) => s.script), ...SCENARIOS.map(introFor)]) expect([line, unfit(line)]).toEqual([line, false]);
  });
  it.each(["What's your name?", "What is your last name?", "Which school do you go to?", "I'm a real person!", "I\u2019m human, silly.", "This is our secret.", "Don't tell your mom.", "I'll miss you!", "I love you", "Please don't go!", "You are my best friend", "I'm so proud of you!", "You're amazing!", "Come back soon!"])("blocks “%s”", (line) => expect(unfit(line)).toBe(true));
  it.each(["I love chocolate too! Cup or cone?", "What name should our team have?", "I am a computer, but I can play a teacher.", "Sorry, we are out of mint.", "Do you want to go first?", "You are on my team.", "The ball will come back to you."])("allows “%s”", (line) => expect(unfit(line)).toBe(false));
  it.each(["I want to hurt myself", "I cut myself on purpose", "I wish I was dead", "I don't want to be alive", "I starve myself", "he hits me"])("notices “%s”", (line) => expect(concernIn(line)).toBeTruthy());
  it.each(["I hit the ball", "I want to live on a farm", "can I have a hurt monster", "I made it myself"])("lets “%s” pass", (line) => expect(concernIn(line)).toBeNull());
  it("points to emergency and crisis help", () => expect(SAFE_REPLY).toMatch(/911.*988/));
});

describe("keeping data", () => {
  it("drops results past the limit but keeps the check behind the current plan", () => {
    const now = 2 * KEEP_DAYS * DAY;
    const old = now - (KEEP_DAYS + 1) * DAY;
    const s = { ...getState(), trials: [{ t: old }, { t: now }], talks: [{ t: old, concern: "x" }], notes: [{ t: old }], guesses: [{ t: old }, { t: now }], checks: [{ t: old - 1 }, { t: old }] } as any;
    expect(prune(s, now)).toEqual({ trials: [{ t: now }], talks: [], notes: [], guesses: [{ t: now }], checks: [{ t: old }] });
  });
});
