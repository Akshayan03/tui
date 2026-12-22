import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Stats } from "../src/logic/api";
import { SAFE_REPLY, SCENARIOS } from "../src/logic/scenarios";

/** A stand-in for the Claude API, so these tests check what we send and how we handle each kind of answer. */
let server: Server;
let ai: typeof import("../server/ai");
let sent: { headers: Record<string, unknown>; body: any }[] = [];
let answer: { status?: number; stop?: string; json?: unknown; raw?: string } = {};

beforeAll(async () => {
  server = createServer((req, res) => {
    let data = "";
    req.on("data", (d) => (data += d));
    req.on("end", () => {
      sent.push({ headers: req.headers, body: JSON.parse(data) });
      res.writeHead(answer.status ?? 200, { "content-type": "application/json" });
      if (answer.status) return res.end(JSON.stringify({ type: "error", error: { type: "api_error", message: "no" } }));
      const text = answer.raw ?? JSON.stringify(answer.json);
      res.end(JSON.stringify({
        id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-6",
        content: answer.stop === "refusal" ? [] : [{ type: "text", text }],
        stop_reason: answer.stop ?? "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 },
      }));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${(server.address() as AddressInfo).port}`);
  vi.stubEnv("ANTHROPIC_API_KEY", "stand-in");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  ai = await import("../server/ai");
});
afterAll(() => void server.close());
beforeEach(() => { sent = []; answer = {}; });

const talkReq = (text: string) => ({ scenario: SCENARIOS[0].id, age: 8, turns: [{ who: "humkite" as const, text: "Hi!" }, { who: "child" as const, text }] });
const stats: Stats = {
  age: 8, days: 3, minutes: 24, talks: 1, engineAgreement: { same: 9, total: 10 },
  sounds: [{ sound: "r", level: "Word", weekTries: 90, tries: 60, decided: 50, percent: 72, previousPercent: 61, selfAgreement: 80 }],
};

describe("Claude requests", () => {
  it("asks the right model for structured output, with a fallback and an effort level", async () => {
    answer.json = { reply: "One pizza coming up. Anything to drink?", concern: false };
    const out = await ai.talk(talkReq("can I have a pizza"));
    expect(out).toEqual({ reply: "One pizza coming up. Anything to drink?", concern: null, done: false, source: "ai" });
    const { body, headers } = sent[0];
    expect(body.model).toBe("claude-opus-5-6");
    expect(body.fallbacks).toBe("default");
    expect(headers["anthropic-beta"]).toContain("server-side-fallback-2026-07-01");
    expect(body.output_config).toMatchObject({ effort: "low", format: { type: "json_schema" } });
    expect(body).not.toHaveProperty("temperature");
  });
  it("stops the scene without calling the API when a child says something unsafe", async () => {
    const out = await ai.talk(talkReq("he hits me and I'm scared to go home"));
    expect(out).toMatchObject({ reply: SAFE_REPLY, done: true });
    expect(out.concern).toBeTruthy();
    expect(sent).toHaveLength(0);
  });
  it("replaces the reply when Claude sees a concern the word list missed", async () => {
    answer.json = { reply: "Oh, tell me more about that!", concern: true };
    const out = await ai.talk(talkReq("something bad happens when I get home"));
    expect(out).toMatchObject({ reply: SAFE_REPLY, done: true, concern: "something bad happens when I get home" });
  });
  it("uses the written line when Claude asks who the child is", async () => {
    answer.json = { reply: "Coming right up! What's your name?", concern: false };
    const out = await ai.talk(talkReq("chocolate please"));
    expect(out).toMatchObject({ source: "built-in", reply: SCENARIOS[0].script[1] });
  });
  it.each([
    ["a refusal", { stop: "refusal" }],
    ["a cut-off answer", { stop: "max_tokens", raw: '{"reply":"Hel' }],
    ["a schema failure", { stop: "schema_enforcement_failed", raw: "nope" }],
    ["a server error", { status: 500 }],
    ["being signed out", { status: 401 }],
  ])("keeps the conversation going after %s", async (_name, a) => {
    answer = a;
    const out = await ai.talk(talkReq("can I have a pizza"));
    expect(out.source).toBe("built-in");
    expect(out.reply.length).toBeGreaterThan(0);
    expect(out.concern).toBeNull();
  });
  it("drops practice words the engine could misjudge", async () => {
    answer.json = { items: ["robot", "rabbit", "red rocket", "car", "robot", "pizza", ""] };
    const out = await ai.practicePack({ sound: "r", level: 2, interests: "robots", age: 8 });
    expect(out.items).toContain("robot");
    expect(out.items).toContain("rabbit");
    expect(out.items).not.toContain("red rocket");
    expect(out.items).not.toContain("pizza");
    expect(out.items.filter((i) => i === "robot")).toHaveLength(1);
    expect(out.rejected).toBeGreaterThanOrEqual(2);
  });
  it("sends numbers only for summaries and notes, and falls back when Claude is unreachable", async () => {
    answer.json = { text: "A good week." };
    expect(await ai.parentSummary(stats)).toEqual({ text: "A good week.", source: "ai" });
    expect(JSON.parse(sent[0].body.messages[0].content)).toEqual(stats);
    answer = { status: 500 };
    const note = await ai.sessionNote(stats);
    expect(note.source).toBe("built-in");
    expect(note.text).toContain("72%");
    expect(note.text).toContain("[Clinician");
  });
});

describe("plan wording", () => {
  const req = { age: 7, interests: "trains", stutters: false, hasTherapist: false, patterns: [], focus: [{ sound: "r" as const, startAt: "Sound" }], later: [], seeTherapist: false, talkGoals: [] };
  it("returns three activities and tells Claude the plan is already decided", async () => {
    answer.json = { overview: "We start with R.", home: ["a", "b", "c", "d"] };
    expect(await ai.planText(req)).toEqual({ overview: "We start with R.", home: ["a", "b", "c"], source: "ai" });
    expect(JSON.stringify(sent[0].body.system)).toContain("already decided");
  });
  it("fails when it has too little to show, so the app uses its own text", async () => {
    answer.json = { overview: "We start with R.", home: ["a"] };
    await expect(ai.planText(req)).rejects.toThrow();
  });
});
