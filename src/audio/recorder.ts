import { rms } from "../engine/dsp";

export interface Recording {
  samples: Float32Array;
  rate: number;
}

export class MicError extends Error {
  constructor(readonly reason: "denied" | "missing" | "unsupported" | "stopped") {
    super(reason);
  }
}

/** Even a silent room sends sound many times a second, so this long with nothing means the microphone is gone. */
const NO_SOUND_MS = 2500;
/** A room that has been this loud the whole time has someone talking in it. */
const TALKING = 0.03;

/**
 * Microphone access. Audio lives in memory only and is dropped when a recording is scored,
 * unless the family has chosen to keep clips for their therapist.
 */
export class Mic {
  private chunks: Float32Array[] = [];
  private length = 0;
  private listeners = new Set<() => void>();

  private finishNow: (() => void) | null = null;
  /** Set when the device takes the microphone away: a phone call, another app, or headphones pulled out. */
  private lost = false;
  private onLost: (() => void) | null = null;

  private constructor(readonly rate: number, private shut: () => void) {}

  static async open(): Promise<Mic> {
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new MicError("unsupported");
    let stream: MediaStream;
    try {
      // The browser's voice clean-up removes exactly the high hiss we need to measure, so turn it off.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 },
      });
    } catch (error) {
      throw new MicError(error instanceof DOMException && error.name === "NotFoundError" ? "missing" : "denied");
    }
    // iPads play sound through the quiet earpiece once a microphone is open, unless told both are in use.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "play-and-record";
    const context = new AudioContext();
    const mic = new Mic(context.sampleRate, () => {
      stream.getTracks().forEach((t) => t.stop());
      void context.close().catch(() => {});
      if (session) session.type = "auto";
    });
    try {
      await context.audioWorklet.addModule("/tap.js");
      await context.resume();
    } catch (error) {
      // Never leave the microphone on behind a screen that says it failed.
      mic.close();
      throw error;
    }
    const lose = () => {
      mic.lost = true;
      mic.onLost?.();
    };
    stream.getTracks().forEach((t) => t.addEventListener("ended", lose));
    context.addEventListener("statechange", () => context.state !== "running" && lose());
    const tap = new AudioWorkletNode(context, "tap", { numberOfOutputs: 1 });
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => mic.push(e.data);
    const mute = new GainNode(context, { gain: 0 });
    context.createMediaStreamSource(stream).connect(tap).connect(mute).connect(context.destination);
    return mic;
  }

  /** A microphone that hears only what `say` gives it, at real speed. For the demo, so it runs the real code on any laptop. */
  static pretend(rate: number): Mic {
    let from = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      for (let due = Math.floor(((now - from) / 1000) * rate / 128); due > 0; due--) {
        from += (128 / rate) * 1000;
        const chunk = Float32Array.from({ length: 128 }, (_, i) => mic.line?.[mic.at + i] ?? Math.sin((mic.at + i) * 12.9898) * 1e-4);
        mic.at += 128;
        mic.push(chunk);
      }
    }, 16);
    const mic = new Mic(rate, () => clearInterval(timer));
    return mic;
  }
  private line: Float32Array | null = null;
  private at = 0;
  say(samples: Float32Array) {
    this.line = samples;
    this.at = 0;
  }

  private push(chunk: Float32Array) {
    this.chunks.push(chunk);
    this.length += chunk.length;
    while (this.length - this.chunks[0].length > this.rate * 12) this.length -= this.chunks.shift()!.length;
    this.listeners.forEach((f) => f());
  }

  /** The last `seconds` of audio. */
  latest(seconds: number): Float32Array {
    const want = Math.min(this.length, Math.round(seconds * this.rate));
    const out = new Float32Array(want);
    let at = want;
    for (let i = this.chunks.length - 1; i >= 0 && at > 0; i--) {
      const c = this.chunks[i];
      const take = Math.min(at, c.length);
      out.set(c.subarray(c.length - take), at - take);
      at -= take;
    }
    return out;
  }

  /**
   * Records one try. Stops after a pause once the child has spoken, or at `maxSeconds`.
   * `finish` ends it early and keeps what was said. `pause` is generous where a child may stutter or stop to think.
   */
  record(options: { maxSeconds: number; pause: number; onLevel?: (level: number) => void; signal: AbortSignal }): Promise<Recording> {
    return new Promise((resolve, reject) => {
      if (this.lost) return reject(new MicError("stopped"));
      let captured = 0;
      const levels: number[] = [];
      let floor = Infinity;
      const parts: Float32Array[] = [];
      const stopped = () => {
        done();
        reject(new MicError("stopped"));
      };
      // Everything below runs when sound arrives. If none does, nothing would ever end the wait.
      let silent = setTimeout(stopped, NO_SOUND_MS);
      const done = () => {
        clearTimeout(silent);
        this.onLost = null;
        this.listeners.delete(step);
        this.finishNow = null;
        options.signal.removeEventListener("abort", stop);
      };
      const finish = () => {
        done();
        const samples = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
        let at = 0;
        for (const p of parts) {
          samples.set(p, at);
          at += p.length;
        }
        resolve({ samples, rate: this.rate });
      };
      const stop = () => {
        done();
        reject(new DOMException("Stopped", "AbortError"));
      };
      let window = 0;
      let windowSum = 0;
      const heard = () => levels.filter((l) => l > Math.max(0.006, floor * 4)).length;
      const step = () => {
        const chunk = this.chunks[this.chunks.length - 1];
        parts.push(chunk);
        captured += chunk.length / this.rate;
        windowSum += rms(chunk) ** 2;
        if (++window < 8) return;
        clearTimeout(silent);
        silent = setTimeout(stopped, NO_SOUND_MS);
        const level = Math.sqrt(windowSum / window);
        window = windowSum = 0;
        floor = Math.min(floor, level);
        levels.push(level);
        options.onLevel?.(Math.min(1, level * 8));
        // Judged again each time, because a child who is already talking makes the room look loud until they stop.
        const gate = Math.max(0.006, floor * 4);
        const quietFor = ((levels.length - 1 - levels.findLastIndex((l) => l > gate)) * captured) / levels.length;
        if (captured >= options.maxSeconds || (heard() >= 3 && quietFor > options.pause)) finish();
      };
      options.signal.addEventListener("abort", stop);
      this.listeners.add(step);
      this.onLost = stopped;
      // Tapping the button before saying anything means "never mind". After that it means "I'm done".
      this.finishNow = () => (heard() >= 3 || (levels.length >= 3 && floor > TALKING) ? finish() : stop());
    });
  }

  finish() {
    this.finishNow?.();
  }

  close() {
    this.shut();
  }
}
