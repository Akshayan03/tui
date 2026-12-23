import { rms } from "../engine/dsp";

export interface Recording {
  samples: Float32Array;
  rate: number;
}

export class MicError extends Error {
  constructor(readonly reason: "denied" | "missing" | "unsupported") {
    super(reason);
  }
}

/**
 * Microphone access. Audio lives in memory only and is dropped when a recording is scored,
 * unless the family has chosen to keep clips for their therapist.
 */
export class Mic {
  private chunks: Float32Array[] = [];
  private length = 0;
  private listeners = new Set<() => void>();

  private finishNow: (() => void) | null = null;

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
    const context = new AudioContext();
    const mic = new Mic(context.sampleRate, () => {
      stream.getTracks().forEach((t) => t.stop());
      void context.close();
    });
    await context.audioWorklet.addModule("/tap.js");
    await context.resume();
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
      let captured = 0;
      let heard = 0;
      let lastLoud = 0;
      let floor = Infinity;
      const parts: Float32Array[] = [];
      const done = () => {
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
      const step = () => {
        const chunk = this.chunks[this.chunks.length - 1];
        parts.push(chunk);
        captured += chunk.length / this.rate;
        windowSum += rms(chunk) ** 2;
        if (++window < 8) return;
        const level = Math.sqrt(windowSum / window);
        window = windowSum = 0;
        floor = Math.min(floor, level);
        options.onLevel?.(Math.min(1, level * 8));
        if (level > Math.max(0.006, floor * 4)) {
          heard += 1;
          lastLoud = captured;
        }
        if (captured >= options.maxSeconds || (heard >= 3 && captured - lastLoud > options.pause)) finish();
      };
      options.signal.addEventListener("abort", stop);
      this.listeners.add(step);
      // Tapping the button before saying anything means "never mind". After that it means "I'm done".
      this.finishNow = () => (heard >= 3 ? finish() : stop());
    });
  }

  finish() {
    this.finishNow?.();
  }

  close() {
    this.shut();
  }
}
