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

  private constructor(
    private context: AudioContext,
    private stream: MediaStream,
  ) {}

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
    const mic = new Mic(context, stream);
    await context.audioWorklet.addModule("/tap.js");
    await context.resume();
    const tap = new AudioWorkletNode(context, "tap", { numberOfOutputs: 1 });
    tap.port.onmessage = (e: MessageEvent<Float32Array>) => mic.push(e.data);
    const mute = new GainNode(context, { gain: 0 });
    context.createMediaStreamSource(stream).connect(tap).connect(mute).connect(context.destination);
    return mic;
  }

  get rate(): number {
    return this.context.sampleRate;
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
   * `pause` is generous where a child may stutter or stop to think.
   */
  record(options: { maxSeconds: number; pause: number; onLevel?: (level: number) => void; signal: AbortSignal }): Promise<Recording> {
    return new Promise((resolve, reject) => {
      let captured = 0;
      let heard = 0;
      let lastLoud = 0;
      let floor = Infinity;
      const parts: Float32Array[] = [];
      const finish = () => {
        this.listeners.delete(step);
        options.signal.removeEventListener("abort", stop);
        const samples = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
        let at = 0;
        for (const p of parts) {
          samples.set(p, at);
          at += p.length;
        }
        resolve({ samples, rate: this.rate });
      };
      const stop = () => {
        this.listeners.delete(step);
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
    });
  }

  close() {
    this.stream.getTracks().forEach((t) => t.stop());
    void this.context.close();
  }
}
