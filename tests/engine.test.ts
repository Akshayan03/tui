import { describe, expect, it } from "vitest";
import { neutralF3, qualityProblem, scoreR, scoreS, shCentroid, type VoiceProfile } from "../src/engine/score";

const RATE = 48000;

/** Small seeded generator so every run sees identical noise. */
function noise(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return (s / 4294967296) * 2 - 1;
  };
}

function resonator(f: number, bw: number) {
  const r = Math.exp((-Math.PI * bw) / RATE);
  const b = 2 * r * Math.cos((2 * Math.PI * f) / RATE);
  let y1 = 0;
  let y2 = 0;
  return (x: number) => {
    const y = x * (1 - b + r * r) + b * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Source-filter vowel: glottal pulses through resonances. `scale` shrinks the vocal tract. */
function vowel(formants: number[], pitch: number, seconds: number, scale: number): Float32Array {
  const filters = formants.map((f, i) => resonator(f * scale, 70 + i * 30));
  const out = new Float32Array(RATE * seconds);
  let phase = 0;
  let tilt = 0;
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    phase += (pitch * (1 + 0.02 * Math.sin(i / 3000))) / RATE;
    let pulse = 0;
    if (phase >= 1) {
      phase -= 1;
      pulse = 1;
    }
    tilt = pulse + 0.93 * tilt;
    out[i] = filters.reduce((x, f) => f(x), tilt);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const fade = RATE * 0.03;
  return out.map((v, i) => ((v / peak) * 0.5 * Math.min(1, i / fade, (out.length - i) / fade)) as number);
}

function hiss(centre: number, bw: number, seconds: number, level: number, seed = 1): Float32Array {
  const n = noise(seed);
  const a = resonator(centre, bw);
  const out = new Float32Array(RATE * seconds);
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = a(n());
    peak = Math.max(peak, Math.abs(out[i]));
  }
  return out.map((v) => (v / peak) * level);
}

const join = (...parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
const silence = (s: number) => new Float32Array(RATE * s).map((_, i) => Math.sin(i * 12.9898) * 1e-4);

const NEUTRAL = [600, 1300, 2500, 3500, 4500];
const R = [400, 1250, 1650, 3300, 4500];
const W = [350, 750, 2250, 3400, 4500];
const EE = [300, 2250, 3000, 3600, 4500];

describe.each([
  ["adult", 1, 120],
  ["ten-year-old", 1.2, 230],
  ["seven-year-old", 1.3, 270],
])("R on a synthetic %s voice", (_, scale, pitch) => {
  const say = (f: number[]) => join(silence(0.2), vowel(f, pitch, 0.35, scale), silence(0.2));
  const refF3 = neutralF3(join(silence(0.2), vowel(NEUTRAL, pitch, 0.8, scale), silence(0.2)), RATE);
  const profile: VoiceProfile = { refF3: refF3!, shCentroid: null, sampleRate: RATE };

  it("calibrates to within 8% of the true neutral F3", () => {
    expect(refF3).not.toBeNull();
    expect(Math.abs(refF3! / (2500 * scale) - 1)).toBeLessThan(0.08);
  });
  it("accepts R and rejects W and EE", () => {
    expect(scoreR(say(R), RATE, profile)).toMatchObject({ ok: true, verdict: "yes" });
    expect(scoreR(say(W), RATE, profile)).toMatchObject({ ok: true, verdict: "not-yet" });
    expect(scoreR(say(EE), RATE, profile)).toMatchObject({ ok: true, verdict: "not-yet" });
  });
});

describe("S", () => {
  const word = (h: Float32Array) => join(silence(0.2), h, vowel(NEUTRAL, 240, 0.3, 1.2), silence(0.2));
  const sh = shCentroid(join(silence(0.2), hiss(3800, 1500, 0.6, 0.3), silence(0.2)), RATE);
  const profile: VoiceProfile = { refF3: 3000, shCentroid: sh, sampleRate: RATE };

  it("hears the child's own SH", () => expect(sh).toBeGreaterThan(2500));
  it("accepts S, rejects SH and a missing S", () => {
    expect(scoreS(word(hiss(8000, 1200, 0.18, 0.25)), RATE, profile)).toMatchObject({ ok: true, verdict: "yes" });
    expect(scoreS(word(hiss(3800, 1500, 0.18, 0.25)), RATE, profile)).toMatchObject({ ok: true, verdict: "not-yet" });
    expect(scoreS(join(silence(0.2), vowel(NEUTRAL, 240, 0.4, 1.2), silence(0.2)), RATE, profile)).toMatchObject({ ok: true, verdict: "not-yet" });
  });
  it("blames the microphone, not the child, when the top of the sound is missing", () => {
    // A steep low-pass at 5 kHz, as a cheap headset or call codec would apply.
    const cut = (x: Float32Array) => {
      let y = Float64Array.from(x);
      const a = 1 - Math.exp((-2 * Math.PI * 1500) / RATE);
      for (let pass = 0; pass < 10; pass++) {
        let z = 0;
        y = y.map((v) => (z += a * (v - z)));
      }
      const peak = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      return Float32Array.from(y, (v) => (v / peak) * 0.3);
    };
    const muffled = join(silence(0.2), cut(hiss(3800, 1500, 0.6, 0.3)), silence(0.2));
    expect(shCentroid(muffled, RATE)).toBeNull();
  });
  it("never passes a weak, diffuse TH-like hiss", () => {
    const r = scoreS(word(hiss(6500, 9000, 0.12, 0.05)), RATE, profile);
    expect(r.ok && r.verdict).not.toBe("yes");
  });
  it("refuses to score when the microphone cannot carry S", () => {
    expect(scoreS(word(hiss(3800, 1500, 0.18, 0.25)), 16000, profile)).toMatchObject({ ok: false, problem: "mic-range" });
    expect(scoreS(word(hiss(8000, 1200, 0.18, 0.25)), RATE, { ...profile, shCentroid: null })).toMatchObject({ ok: false });
  });
});

describe("recording quality", () => {
  it("rejects silence, clipping, snippets and steady noise instead of guessing", () => {
    const n = noise(3);
    expect(qualityProblem(silence(1), RATE)).toBe("quiet");
    expect(qualityProblem(new Float32Array(RATE).map((_, i) => Math.sign(Math.sin(i / 20))), RATE)).toBe("clipped");
    expect(qualityProblem(new Float32Array(1000), RATE)).toBe("short");
    expect(qualityProblem(new Float32Array(RATE).map(() => n() * 0.1), RATE)).toBe("noisy");
  });
  it("does not calibrate from noise", () => {
    const n = noise(4);
    expect(neutralF3(new Float32Array(RATE).map(() => n() * 0.1), RATE)).toBeNull();
  });
});
