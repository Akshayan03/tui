import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Mic, MicError, type Recording } from "../src/audio/recorder";

const RATE = 48000;
type Insides = Pick<Mic, "record" | "finish"> & { push: (x: Float32Array) => void; lost: boolean; onLost: (() => void) | null };
const open = () => new (Mic as unknown as new (rate: number, shut: () => void) => Insides)(RATE, () => {});
const loud = () => Float32Array.from({ length: 128 }, (_, i) => Math.sin(i / 4) * 0.3);
const quiet = () => new Float32Array(128).fill(1e-4);
const feed = (mic: Insides, make: () => Float32Array, seconds: number) => { for (let i = 0; i < (seconds * RATE) / 128; i++) mic.push(make()); };
const start = (mic: Insides) => mic.record({ maxSeconds: 4, pause: 0.7, signal: new AbortController().signal });
const reason = (p: Promise<Recording>) => p.then(() => "recorded", (e) => (e instanceof MicError ? e.reason : "other"));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("the microphone", () => {
  it("records until a pause", async () => {
    const mic = open();
    const take = start(mic);
    feed(mic, quiet, 0.3);
    feed(mic, loud, 0.5);
    feed(mic, quiet, 1);
    expect((await take).samples.length).toBeGreaterThan(RATE);
  });
  it("gives up when no sound arrives at all, instead of listening forever", async () => {
    const take = reason(start(open()));
    await vi.advanceTimersByTimeAsync(3000);
    expect(await take).toBe("stopped");
  });
  it("gives up when the sound stops part way, as in a phone call", async () => {
    const mic = open();
    const take = reason(start(mic));
    feed(mic, loud, 0.5);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await take).toBe("stopped");
  });
  it("says so at once when the device takes the microphone away", async () => {
    const mic = open();
    const take = reason(start(mic));
    mic.lost = true;
    mic.onLost?.();
    expect(await take).toBe("stopped");
    expect(await reason(start(mic))).toBe("stopped");
  });
  it("hears a child who was already talking when it started", async () => {
    const mic = open();
    const take = start(mic);
    feed(mic, loud, 0.6);
    feed(mic, quiet, 1);
    expect((await take).samples.length).toBeLessThan(RATE * 2);
    const second = start(mic);
    feed(mic, loud, 0.6);
    mic.finish();
    expect((await second).samples.length).toBeGreaterThan(RATE / 2);
  });
  it("treats a tap before any word as never mind", async () => {
    const mic = open();
    const take = reason(start(mic));
    feed(mic, quiet, 0.5);
    mic.finish();
    expect(await take).toBe("other");
  });
  it("leaves no timer behind after a normal try", async () => {
    const mic = open();
    const take = start(mic);
    feed(mic, loud, 0.5);
    feed(mic, quiet, 1);
    await take;
    expect(vi.getTimerCount()).toBe(0);
  });
});
