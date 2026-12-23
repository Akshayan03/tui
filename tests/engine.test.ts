import { describe, expect, it } from "vitest";
import { neutralF3, qualityProblem, scoreR, scoreS, shCentroid, type VoiceProfile } from "../src/engine/score";
import { EE, hiss, join, NEUTRAL, noise, R, RATE, silence, vowel, W, type Mouth } from "../src/engine/synth";

describe.each([
  ["adult", 1, 120],
  ["ten-year-old", 1.2, 230],
  ["seven-year-old", 1.3, 270],
])("R on a synthetic %s voice", (_, scale, pitch) => {
  const say = (f: Mouth) => join(silence(0.2), vowel(f, pitch, 0.35, scale), silence(0.2));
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
