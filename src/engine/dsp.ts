/** Low-level signal processing. Pure functions, no browser APIs, so all of it is unit-tested. */

export function rms(x: Float32Array, from = 0, to = x.length): number {
  let sum = 0;
  for (let i = from; i < to; i++) sum += x[i] * x[i];
  return Math.sqrt(sum / Math.max(1, to - from));
}

export function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return NaN;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))];
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** 0 at `zero`, 1 at `one`, linear between. Works in either direction. */
export const ramp = (v: number, zero: number, one: number) => clamp01((v - zero) / (one - zero));

/** Windowed-sinc low-pass followed by integer decimation. */
export function decimate(x: Float32Array, factor: number): Float32Array {
  if (factor <= 1) return x;
  const half = factor * 8;
  const fc = 0.45 / factor;
  const h = new Float32Array(2 * half + 1);
  let gain = 0;
  for (let i = -half; i <= half; i++) {
    const sinc = i === 0 ? 2 * fc : Math.sin(2 * Math.PI * fc * i) / (Math.PI * i);
    h[i + half] = sinc * (0.54 + 0.46 * Math.cos((Math.PI * i) / half));
    gain += h[i + half];
  }
  const out = new Float32Array(Math.floor(x.length / factor));
  for (let n = 0; n < out.length; n++) {
    let acc = 0;
    const c = n * factor;
    for (let k = -half; k <= half; k++) {
      const j = c + k;
      if (j >= 0 && j < x.length) acc += x[j] * h[k + half];
    }
    out[n] = acc / gain;
  }
  return out;
}

/** In-place radix-2 FFT. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const wr = Math.cos(ang * k);
        const wi = Math.sin(ang * k);
        const a = i + k;
        const b = a + len / 2;
        const xr = re[b] * wr - im[b] * wi;
        const xi = re[b] * wi + im[b] * wr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
      }
    }
  }
}

/** Hann-windowed power spectrum of one frame (size must be a power of two). */
export function powerSpectrum(x: Float32Array, start: number, size: number): Float64Array {
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let i = 0; i < size; i++) {
    const s = start + i < x.length ? x[start + i] : 0;
    re[i] = s * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1)));
  }
  fft(re, im);
  const p = new Float64Array(size / 2);
  for (let i = 0; i < p.length; i++) p[i] = re[i] * re[i] + im[i] * im[i];
  return p;
}

/** Normalised autocorrelation peak in the 80-500 Hz range: how voiced a frame is, 0-1. */
export function voicing(x: Float32Array, start: number, size: number, rate: number): number {
  const minLag = Math.floor(rate / 500);
  const maxLag = Math.min(Math.floor(rate / 80), size - 1);
  let best = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let num = 0;
    let a = 0;
    let b = 0;
    for (let i = start; i + lag < start + size && i + lag < x.length; i++) {
      num += x[i] * x[i + lag];
      a += x[i] * x[i];
      b += x[i + lag] * x[i + lag];
    }
    const r = num / (Math.sqrt(a * b) + 1e-12);
    if (r > best) best = r;
  }
  return best;
}

/**
 * Linear prediction coefficients (autocorrelation method, Levinson-Durbin).
 * `lagWindow` (radians/sample) blurs the spectrum slightly so that a child's widely spaced
 * voice harmonics are not mistaken for resonances of the mouth.
 */
export function lpc(frame: Float64Array, order: number, lagWindow = 0): Float64Array | null {
  const r = new Float64Array(order + 1);
  for (let k = 0; k <= order; k++) {
    for (let i = k; i < frame.length; i++) r[k] += frame[i] * frame[i - k];
    r[k] *= Math.exp(-0.5 * (lagWindow * k) ** 2);
  }
  if (r[0] < 1e-10) return null;
  r[0] *= 1.0001;
  const a = new Float64Array(order + 1);
  a[0] = 1;
  let err = r[0];
  for (let i = 1; i <= order; i++) {
    let acc = r[i];
    for (let j = 1; j < i; j++) acc += a[j] * r[i - j];
    const k = -acc / err;
    const prev = a.slice();
    for (let j = 1; j < i; j++) a[j] = prev[j] + k * prev[i - j];
    a[i] = k;
    err *= 1 - k * k;
    if (err <= 0) return null;
  }
  return a;
}

/** Roots of a monic polynomial by Durand-Kerner iteration. */
export function roots(a: Float64Array): { re: number; im: number }[] {
  const n = a.length - 1;
  const z = Array.from({ length: n }, (_, i) => {
    const ang = (2 * Math.PI * i) / n + 0.4;
    return { re: 0.9 * Math.cos(ang), im: 0.9 * Math.sin(ang) };
  });
  for (let iter = 0; iter < 80; iter++) {
    let delta = 0;
    for (let i = 0; i < n; i++) {
      let pr = a[0];
      let pi = 0;
      for (let k = 1; k <= n; k++) {
        const t = pr * z[i].re - pi * z[i].im + a[k];
        pi = pr * z[i].im + pi * z[i].re;
        pr = t;
      }
      let dr = 1;
      let di = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const xr = z[i].re - z[j].re;
        const xi = z[i].im - z[j].im;
        const t = dr * xr - di * xi;
        di = dr * xi + di * xr;
        dr = t;
      }
      const den = dr * dr + di * di + 1e-30;
      const qr = (pr * dr + pi * di) / den;
      const qi = (pi * dr - pr * di) / den;
      z[i].re -= qr;
      z[i].im -= qi;
      delta = Math.max(delta, Math.abs(qr) + Math.abs(qi));
    }
    if (delta < 1e-9) break;
  }
  return z;
}
