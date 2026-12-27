import { describe, expect, it, vi } from "vitest";
import { scoreR } from "../src/engine/score";
import { Mic } from "../src/audio/recorder";
import { byDay, deal, thenAndNow } from "../src/logic/chain";
import { CONTENT } from "../src/logic/content";
import { demoSay, demoVoice } from "../src/logic/demo";
import { dealTurns, PAIRS, tally, TURNS, type Turn } from "../src/logic/pairs";
import { FULL } from "../src/ui/Tree";
import { bloom, DAILY_FLOWERS, newVisitor, PER_TREE, TREES, treeAt, VISITORS, visitorsFor, week } from "../src/logic/tree";
import type { Sound, Trial } from "../src/logic/types";

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe("Guess Game", () => {
  it("uses two different words in every pair, with different pictures", () => {
    for (const [s, list] of Object.entries(PAIRS)) {
      expect(list.length, s).toBeGreaterThanOrEqual(3);
      for (const p of list) {
        expect(p.target.text).not.toBe(p.other.text);
        expect(p.target.emoji, `${s} ${p.target.text}`).not.toBe(p.other.emoji);
      }
    }
  });
  it("hides the other word two or three times, so always guessing the practiced one can't win", () => {
    for (let seed = 1; seed < 200; seed++)
      for (const s of Object.keys(PAIRS) as Sound[]) {
        const turns = dealTurns(s, seeded(seed * 7919));
        expect(turns).toHaveLength(TURNS);
        const others = turns.filter((t) => t.secret === t.other).length;
        expect(others === 2 || others === 3).toBe(true);
        turns.forEach((t, i) => i && expect(t.target).not.toBe(turns[i - 1].target));
      }
  });
  it("counts only tries at the practiced sound, and an unheard one as not understood", () => {
    const [target, other] = [{ text: "key", emoji: "🔑" }, { text: "tea", emoji: "🍵" }];
    const t = (secret: typeof target): Turn => ({ target, other, secret });
    expect(tally([{ turn: t(target), heard: "target" }, { turn: t(target), heard: "other" }, { turn: t(target), heard: "unsure" }, { turn: t(other), heard: "other" }, { turn: t(other), heard: "target" }])).toEqual({ right: 1, total: 3 });
  });
});

describe("Tui's tree", () => {
  const now = new Date(2026, 11, 23, 12).getTime();
  it("opens a flower for finishing, up to a daily limit, and never takes one back", () => {
    let s = { tree: { flowers: 0, day: "", today: 0 } };
    for (let i = 0; i < 10; i++) s = bloom(s, now);
    expect(s.tree.flowers).toBe(DAILY_FLOWERS);
    s = bloom(s, now + 40 * 86_400_000);
    expect(s.tree).toMatchObject({ flowers: DAILY_FLOWERS + 1, today: 1 });
  });
  it("brings a visitor every third flower, and never runs out", () => {
    expect(newVisitor(2, 3)).toBe(VISITORS[0]);
    expect(newVisitor(3, 4)).toBeNull();
    expect(newVisitor(3, 3)).toBeNull();
    for (let n = 3; n < 999; n += 3) expect(newVisitor(n - 1, n)).toBeTruthy();
    expect(newVisitor(VISITORS.length * 3 + 2, VISITORS.length * 3 + 3)).toBe(VISITORS[0]);
    expect(visitorsFor(500)).toHaveLength(VISITORS.length);
    expect(new Set(VISITORS.map((v) => v.name)).size).toBe(VISITORS.length);
    expect(new Set(VISITORS.map((v) => v.emoji)).size).toBe(VISITORS.length);
  });
  it("grows a new tree only after the last flower on the old one has been seen", () => {
    expect(treeAt(0)).toMatchObject({ n: 0, flowers: 0 });
    expect(treeAt(PER_TREE)).toMatchObject({ n: 0, flowers: PER_TREE });
    expect(treeAt(PER_TREE).guests).toHaveLength(16);
    expect(treeAt(PER_TREE + 1)).toMatchObject({ n: 1, flowers: 1, guests: [] });
    expect(treeAt(PER_TREE + 1).tree.bloom).toBe("pohutukawa");
    expect(treeAt(PER_TREE * 4 + 5)).toMatchObject({ n: 4, flowers: 5 });
    expect(treeAt(PER_TREE * 4 + 5).tree.bloom).toBe("kowhai");
    for (const t of TREES) expect(t.visitors).toHaveLength(16);
    expect(FULL).toBeGreaterThanOrEqual(PER_TREE);
  });
  it("shows the week from Monday, with only the days that happened", () => {
    const at = (d: number) => ({ t: new Date(2026, 11, d, 9).getTime() });
    const days = week({ trials: [at(20), at(21)] as Trial[], talks: [at(23)] as any, guesses: [] }, now);
    expect(days.map((d) => d.done)).toEqual([true, false, true, false, false, false, false]);
    expect(days.findIndex((d) => d.today)).toBe(2);
    expect(days.map((d) => d.future)).toEqual([false, false, false, true, true, true, true]);
  });
});

describe("the demo's computer voice", () => {
  it("is judged by the real scoring: every clear R passes and every W doesn't", () => {
    const voice = demoVoice();
    expect(voice.refF3).toBeGreaterThan(2000);
    for (const { text } of CONTENT.r[1]) {
      const [good, bad] = [demoSay(text, true), demoSay(text, false)];
      expect([text, scoreR(good.samples, good.rate, voice)]).toMatchObject([text, { ok: true, verdict: "yes" }]);
      expect([text, scoreR(bad.samples, bad.rate, voice)]).toMatchObject([text, { ok: true, verdict: "not-yet" }]);
    }
  });
});

describe("the microphone button", () => {
  const start = (say: boolean, maxSeconds = 60) => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "performance"] });
    const mic = Mic.pretend(48000);
    const recording = mic.record({ maxSeconds, pause: 5, signal: new AbortController().signal });
    if (say) mic.say(demoSay("row", true).samples);
    vi.advanceTimersByTime(1200);
    return { mic, recording };
  };
  it("keeps what was said when a child taps it to finish", async () => {
    const { mic, recording } = start(true);
    mic.finish();
    const rec = await recording;
    expect(rec.samples.length / rec.rate).toBeGreaterThan(1);
    mic.close();
    vi.useRealTimers();
  });
  it("records nothing when it is tapped before anyone speaks", async () => {
    const { mic, recording } = start(false);
    mic.finish();
    await expect(recording).rejects.toThrow("Stopped");
    mic.close();
    vi.useRealTimers();
  });
});

it("compares one level at a time within a day", () => {
  const t = (i: number, level: 1 | 2, ok: boolean) => ({ id: `${i}`, t: new Date(2026, 5, 1, 16, 0, i).getTime(), sound: "r", level, text: "", verdict: ok ? "yes" : "not-yet", decidedBy: "engine" }) as Trial;
  const day = [...Array.from({ length: 10 }, (_, i) => t(i, 1, true)), ...Array.from({ length: 12 }, (_, i) => t(20 + i, 2, i < 3))];
  expect(byDay(day)).toMatchObject([{ level: 2, percent: 25, decided: 12 }]);
});

describe("the words in a round", () => {
  const items = "abcdefgh".split("").map((text) => ({ text }));
  let clock = 1;
  const said = (texts: string, verdict: Trial["verdict"] = "yes"): Trial[] =>
    texts.split("").map((text) => ({ id: text, t: clock++, sound: "r", level: 2, text, verdict, decidedBy: "engine" }));
  const round = (trials: Trial[]) => deal(items, trials, "r", 2).slice(0, 4).map((x) => x.text).join("");
  it("start in order, then bring what has waited longest", () => {
    expect(round([])).toBe("abcd");
    expect(round(said("abcd"))).toBe("efgh");
    expect(round([...said("abcd"), ...said("efgh")])).toBe("abcd");
    expect(round(said("ab"))).toBe("cdef");
  });
  it("bring back one that didn't come out, but never first", () => {
    expect(round([...said("ab"), ...said("cd", "not-yet")])).toBe("ecfg");
    expect(round([...said("c", "not-yet"), ...said("c")])).toBe("abde");
  });
  it("ignore other sounds and levels, tries nobody judged, and short lists", () => {
    expect(round([{ ...said("a")[0], level: 3 }, { ...said("b")[0], sound: "s" }, ...said("c", "close")])).toBe("abcd");
    expect(deal([{ text: "rrr" }], said("a", "not-yet"), "r", 2)).toEqual([{ text: "rrr" }]);
    expect(deal(items, said("abcdefgh", "not-yet"), "r", 2)).toHaveLength(8);
  });
});

describe("then and now", () => {
  const D = 86_400_000;
  const clip = (text: string, day: number, more: Partial<Trial> = {}): Trial => ({ id: `${text}${day}`, t: day * D, sound: "r", level: 2, text, verdict: "yes", decidedBy: "engine", hasClip: true, ...more });
  it("plays one word's first and latest recording, however they were scored", () => {
    const pair = thenAndNow([clip("rose", 1), clip("rain", 2), clip("rain", 9), clip("rose", 12), clip("rose", 20, { verdict: "not-yet" })]);
    expect(pair?.map((t) => t.id)).toEqual(["rose1", "rose20"]);
  });
  it("waits until there is something to hear", () => {
    expect(thenAndNow([])).toBeNull();
    expect(thenAndNow([clip("rose", 1), clip("rose", 4)])).toBeNull();
    expect(thenAndNow([clip("rose", 1, { hasClip: false }), clip("rose", 20)])).toBeNull();
  });
});
