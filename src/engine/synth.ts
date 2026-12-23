/**
 * A small computer voice, made from first principles: pulses or noise through mouth resonances.
 * The tests use it to check the scoring, and the demo uses it to move the live picture without a microphone.
 * It is never used to judge a child, and it is no evidence of accuracy on real speech.
 */
export const RATE = 48000;

/** Small seeded generator so every run hears identical noise. */
export function noise(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return (s / 4294967296) * 2 - 1;
  };
}

function resonator(bw: number) {
  const r = Math.exp((-Math.PI * bw) / RATE);
  let y1 = 0;
  let y2 = 0;
  return (x: number, f: number) => {
    const b = 2 * r * Math.cos((2 * Math.PI * f) / RATE);
    const y = x * (1 - b + r * r) + b * y1 - r * r * y2;
    y2 = y1;
    y1 = y;
    return y;
  };
}

/** Five mouth resonances, for an adult. `scale` shrinks the mouth to a child's. */
export type Mouth = [number, number, number, number, number];
export const NEUTRAL: Mouth = [600, 1300, 2500, 3500, 4500];
export const R: Mouth = [400, 1250, 1650, 3300, 4500];
export const W: Mouth = [350, 750, 2250, 3400, 4500];
export const EE: Mouth = [300, 2250, 3000, 3600, 4500];
export const OH: Mouth = [480, 950, 2450, 3400, 4500];

/** A voice that glides through mouth shapes. Each stop is a shape and the second it is reached. */
export function glide(stops: { at: number; mouth: Mouth }[], pitch: number, seconds: number, scale: number): Float32Array {
  const filters = stops[0].mouth.map((_, i) => resonator(70 + i * 30));
  const out = new Float32Array(Math.round(RATE * seconds));
  let phase = 0;
  let tilt = 0;
  let peak = 0;
  let k = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE;
    while (k < stops.length - 1 && t >= stops[k + 1].at) k++;
    const [a, b] = [stops[k], stops[Math.min(k + 1, stops.length - 1)]];
    const mix = b.at > a.at ? Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at))) : 0;
    phase += (pitch * (1 + 0.02 * Math.sin(i / 3000))) / RATE;
    let pulse = 0;
    if (phase >= 1) {
      phase -= 1;
      pulse = 1;
    }
    tilt = pulse + 0.93 * tilt;
    out[i] = filters.reduce((x, f, n) => f(x, (a.mouth[n] + (b.mouth[n] - a.mouth[n]) * mix) * scale), tilt);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  const fade = RATE * 0.03;
  return out.map((v, i) => (v / peak) * 0.5 * Math.min(1, i / fade, (out.length - i) / fade));
}

export const vowel = (mouth: Mouth, pitch: number, seconds: number, scale: number) => glide([{ at: 0, mouth }], pitch, seconds, scale);

export function hiss(centre: number, bw: number, seconds: number, level: number, seed = 1): Float32Array {
  const n = noise(seed);
  const a = resonator(bw);
  const out = new Float32Array(Math.round(RATE * seconds));
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] = a(n(), centre);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  return out.map((v) => (v / peak) * level);
}

export const join = (...parts: Float32Array[]) => {
  const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
export const silence = (s: number) => new Float32Array(Math.round(RATE * s)).map((_, i) => Math.sin(i * 12.9898) * 1e-4);
