import { decimate, lpc, median, percentile, powerSpectrum, rms, roots, voicing } from "./dsp";

export interface Formants {
  f1: number;
  f2: number;
  f3: number;
}

/** Formant analysis rate. 12 kHz keeps the 0-6 kHz band, where a child's first four formants sit. */
export const FORMANT_RATE = 12000;

export function toFormantRate(x: Float32Array, rate: number): { x: Float32Array; rate: number } {
  const factor = Math.max(1, Math.round(rate / FORMANT_RATE));
  return { x: decimate(x, factor), rate: rate / factor };
}

interface Peak {
  f: number;
  bw: number;
}

/** Resonances of one frame of decimated voiced speech, lowest first. */
function peaksAt(x: Float32Array, start: number, rate: number, order: number): Peak[] {
  const size = Math.round(rate * 0.032);
  if (start < 1 || start + size > x.length) return [];
  const frame = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const w = 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (size - 1));
    frame[i] = (x[start + i] - 0.97 * x[start + i - 1]) * w;
  }
  const a = lpc(frame, order, (2 * Math.PI * 70) / rate);
  if (!a) return [];
  return roots(a)
    .filter((z) => z.im > 0)
    .map((z) => ({
      f: (Math.atan2(z.im, z.re) * rate) / (2 * Math.PI),
      bw: (-Math.log(Math.hypot(z.re, z.im) + 1e-9) * rate) / Math.PI,
    }))
    .filter((p) => p.f > 220 && p.f < rate / 2 - 250 && p.bw < 900)
    .sort((p, q) => p.f - q.f);
}

/** Every plausible (F1, F2, F3) reading of a set of peaks, with a cost for how odd it is. */
function readings(peaks: Peak[], refF3: number | null): (Formants & { cost: number })[] {
  // Once we know the child's own neutral F3 we know how long their vocal tract is, so the
  // plausible range for every resonance scales with it. Before that, allow any speaker.
  const limits = refF3
    ? { f1: [0.09, 0.42], f2: [0.2, 1.0], f3: [0.52, 1.3] }
    : { f1: [470 / 3000, 1100 / 3000], f2: [900 / 3000, 2600 / 3000], f3: [1900 / 3000, 4300 / 3000] };
  const ref = refF3 ?? 3000;
  const out: (Formants & { cost: number })[] = [];
  const range = (f: number, lo: number, hi: number) => (f < lo ? (lo - f) / 200 : f > hi ? (f - hi) / 200 : 0);
  const n = Math.min(peaks.length, 6);
  for (let i = 0; i < n; i++)
    for (let j = i; j < n; j++)
      for (let k = j; k < n; k++) {
        // A shared peak means two resonances have merged, which really happens (F2/F3 in "r", F1/F2 in "ah").
        if (i === j && j === k) continue;
        const [p, q, r] = [peaks[i], peaks[j], peaks[k]];
        const merged = (i === j ? 1.1 : 0) + (j === k ? 1.6 : 0);
        const skipped = i + Math.max(0, j - i - 1) + Math.max(0, k - j - 1);
        out.push({
          f1: p.f,
          f2: q.f,
          f3: r.f,
          cost:
            merged +
            skipped * 1.2 +
            (p.bw + q.bw + r.bw) / 700 +
            range(p.f, limits.f1[0] * ref, limits.f1[1] * ref) +
            range(q.f, limits.f2[0] * ref, limits.f2[1] * ref) +
            2 * range(r.f, limits.f3[0] * ref, limits.f3[1] * ref) +
            Math.max(0, r.f - q.f - 0.8 * ref) / 150,
        });
      }
  return out;
}

const jump = (a: Formants, b: Formants) =>
  5 * (0.5 * Math.abs(Math.log(a.f1 / b.f1)) + Math.abs(Math.log(a.f2 / b.f2)) + 1.5 * Math.abs(Math.log(a.f3 / b.f3)));

export interface Track extends Formants {
  t: number;
  /** Frame level relative to the loudest frame, 0-1. */
  level: number;
}

/** LPC orders tried for each recording. Small mouths need fewer poles than large ones. */
const ORDERS = [9, 10, 11, 12, 13];

/**
 * Formant track over the voiced part of a recording. For each model order the smoothest path
 * through the candidate resonances is found by dynamic programming, then the best order wins.
 */
export function formantTrack(
  input: Float32Array,
  inputRate: number,
  refF3: number | null = null,
  orders = ORDERS,
): Track[] {
  const { x, rate } = toFormantRate(input, inputRate);
  const hop = Math.round(rate * 0.01);
  const size = Math.round(rate * 0.032);
  const levels: number[] = [];
  for (let s = 1; s + size < x.length; s += hop) levels.push(rms(x, s, s + size));
  const peak = percentile(levels, 0.97);
  const voiced = levels
    .map((level, i) => ({ i, level: level / (peak + 1e-12), s: 1 + i * hop }))
    .filter((f) => f.level > 0.15 && voicing(x, f.s, size, rate) > 0.5);
  if (voiced.length < 4) return [];

  let best: { cost: number; path: Track[] } | null = null;
  for (const order of orders) {
    let prev: { r: Formants; total: number; back: number }[] = [];
    let prevIndex = -10;
    const lattice: { frame: (typeof voiced)[number]; nodes: typeof prev }[] = [];
    let missing = 0;
    for (const frame of voiced) {
      const options = readings(peaksAt(x, frame.s, rate, order), refF3);
      if (options.length === 0) {
        missing++;
        continue;
      }
      const near = frame.i - prevIndex <= 3;
      const nodes = options.map((r) => {
        let total = Infinity;
        let back = 0;
        prev.forEach((p, k) => {
          const c = p.total + (near ? jump(p.r, r) : 0);
          if (c < total) {
            total = c;
            back = k;
          }
        });
        return { r, total: (prev.length ? total : 0) + r.cost, back };
      });
      lattice.push({ frame, nodes });
      prev = nodes;
      prevIndex = frame.i;
    }
    if (lattice.length < 4) continue;
    let at = prev.reduce((b, n, k) => (n.total < prev[b].total ? k : b), 0);
    const cost = prev[at].total / lattice.length + (missing / voiced.length) * 5;
    if (best && cost >= best.cost) continue;
    const path: Track[] = [];
    for (let i = lattice.length - 1; i >= 0; i--) {
      const { frame, nodes } = lattice[i];
      path.push({ t: frame.i * 0.01, level: frame.level, f1: nodes[at].r.f1, f2: nodes[at].r.f2, f3: nodes[at].r.f3 });
      at = nodes[at].back;
    }
    best = { cost, path: path.reverse() };
  }
  if (!best) return [];
  const raw = best.path;
  return raw.map((p, i) => {
    const near = raw.slice(Math.max(0, i - 2), i + 3).filter((q) => Math.abs(q.t - p.t) <= 0.03);
    return { ...p, f1: median(near.map((q) => q.f1)), f2: median(near.map((q) => q.f2)), f3: median(near.map((q) => q.f3)) };
  });
}

export interface Friction {
  /** True when the microphone or codec removed everything above about 7.5 kHz. */
  cutOff: boolean;
  /** Spectral centroid in Hz: how "high and sharp" the hiss is. */
  centroid: number;
  /** Spectral spread in Hz: a diffuse hiss (like "th") is wide. */
  spread: number;
  /** Level of the hiss relative to the loudest vowel, in dB. */
  levelDb: number;
  /** Total length of the hiss in seconds. */
  duration: number;
}

const FRAME = 1024;

/** Finds the hiss in a recording and describes it. Returns null if there is none. */
export function friction(x: Float32Array, rate: number): Friction | null {
  const hop = FRAME >> 1;
  const binHz = rate / FRAME;
  const top = Math.min(rate / 2, 12000);
  const frames: { spec: Float64Array; level: number; high: number; i: number }[] = [];
  for (let s = 0, i = 0; s + FRAME <= x.length; s += hop, i++) {
    const spec = powerSpectrum(x, s, FRAME);
    let total = 0;
    let high = 0;
    for (let k = 1; k < spec.length; k++) {
      if (k * binHz < 100) continue;
      total += spec[k];
      if (k * binHz > 2000) high += spec[k];
    }
    frames.push({ spec, level: rms(x, s, s + FRAME), high: high / (total + 1e-20), i });
  }
  if (frames.length === 0) return null;
  const peak = percentile(frames.map((f) => f.level), 0.98);
  const floor = percentile(frames.map((f) => f.level), 0.05);
  const hiss = frames.filter((f) => f.high > 0.7 && f.level > Math.max(floor * 2.5, peak * 0.015));
  if (hiss.length * hop / rate < 0.04) return null;

  // Average the frames: single-frame noise spectra are too variable to measure.
  const avg = new Float64Array(FRAME / 2);
  for (const f of hiss) for (let k = 0; k < avg.length; k++) avg[k] += f.spec[k];
  let mass = 0;
  let m1 = 0;
  for (let k = 0; k < avg.length; k++) {
    const hz = k * binHz;
    if (hz < 1000 || hz > top) continue;
    mass += avg[k];
    m1 += avg[k] * hz;
  }
  m1 /= mass;
  let m2 = 0;
  for (let k = 0; k < avg.length; k++) {
    const hz = k * binHz;
    if (hz < 1000 || hz > top) continue;
    m2 += avg[k] * (hz - m1) ** 2;
  }
  // Any real hiss still has some energy at 7.5-9 kHz. When there is none at all, a headset or
  // codec has cut the top off, and a perfect S would look like a poor one.
  const band = (from: number, to: number) => {
    let sum = 0;
    for (let k = Math.ceil(from / binHz); k < Math.min(avg.length, to / binHz); k++) sum += avg[k];
    return sum;
  };
  const loudest = Math.max(...[1500, 3000, 4500, 6000, 7500, 9000, 10500].map((hz) => band(hz, hz + 1500)));
  const level = median(hiss.map((f) => f.level));
  return {
    cutOff: band(7500, 9000) < loudest * 10 ** -4.5,
    centroid: m1,
    spread: Math.sqrt(m2 / mass),
    levelDb: 20 * Math.log10(level / peak),
    duration: (hiss.length * hop) / rate,
  };
}
