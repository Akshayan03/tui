import { useEffect, useState } from "react";
import type { Mic } from "../audio/recorder";
import { formantTrack, friction } from "../engine/analysis";
import { median } from "../engine/dsp";
import { rhoticity, type ScoredSound, type VoiceProfile } from "../engine/score";

interface Reading {
  /** Heights 0-1. For R: third and second resonance. For S: how high the hiss is. */
  high: number;
  low: number;
  hit: number;
}

const height = (ratio: number) => Math.min(1, Math.max(0, (ratio - 0.2) / 0.95));

function readNow(mic: Mic, sound: ScoredSound, voice: VoiceProfile): Reading | null {
  const x = mic.latest(0.14);
  if (sound === "r") {
    const track = formantTrack(x, mic.rate, voice.refF3, [10, 11, 12]);
    if (track.length < 4) return null;
    const f = { f2: median(track.map((t) => t.f2)), f3: median(track.map((t) => t.f3)) };
    return { high: height(f.f3 / voice.refF3), low: height(f.f2 / voice.refF3), hit: rhoticity(f, voice.refF3) };
  }
  const f = friction(x, mic.rate);
  if (!f || !voice.shCentroid) return null;
  const ratio = f.centroid / voice.shCentroid;
  return { high: Math.min(1, Math.max(0.05, (ratio - 0.8) / 0.9)), low: 0, hit: Math.min(1, Math.max(0, (ratio - 1.12) / 0.33)) };
}

/**
 * Visual-acoustic biofeedback. In a real R the third resonance drops until it nearly meets the
 * second, so the cloud IS the third and Tui's hill IS the second: the child brings them together.
 * For S the kite's height is the pitch of the hiss, with the child's own SH as the low mark.
 */
export function LiveTarget({ mic, sound, voice, active }: { mic: Mic | null; sound: ScoredSound; voice: VoiceProfile; active: boolean }) {
  const [now, setNow] = useState<Reading | null>(null);
  useEffect(() => {
    if (!mic || !active) return;
    let last: Reading | null = null;
    const id = setInterval(() => {
      const r = readNow(mic, sound, voice);
      if (r) {
        const mix = (a: number, b: number) => a * 0.45 + b * 0.55;
        last = last ? { high: mix(last.high, r.high), low: mix(last.low, r.low), hit: mix(last.hit, r.hit) } : r;
      }
      setNow(last);
    }, 70);
    return () => clearInterval(id);
  }, [mic, sound, voice, active]);

  const y = (h: number) => 225 - h * 160;
  const hit = (now?.hit ?? 0) > 0.6;
  const label = sound === "r" ? "Bring the cloud down to touch Tui" : "Blow the kite up high";
  return (
    <figure className={`live ${hit ? "live-hit" : ""}`}>
      <svg viewBox="0 0 400 240" role="img" aria-label={label}>
        <rect width="400" height="240" rx="24" fill="var(--sky-deep)" />
        <circle cx="342" cy="50" r="24" fill="var(--sun)" opacity={hit ? 1 : 0.35} />
        {sound === "r" ? (
          <>
            <g style={{ transform: `translateY(${y(now?.low ?? 0.3)}px)` }} className="glide">
              <path d="M-10 22C80-6 320-6 410 22V260H-10Z" fill="var(--leaf-soft)" />
              <circle cx="200" cy="-14" r="19" fill="var(--bird)" />
              <path d="M187-6c4-5 22-5 26 0-2 7-7 11-13 11s-11-4-13-11Z" fill="var(--breast)" />
              <path d="M182-14c-4 5-4 10-1 15 4-2 6-7 6-12ZM218-14c4 5 4 10 1 15-4-2-6-7-6-12Z" fill="var(--wing)" />
              <circle cx="192.5" cy="-19" r="4.6" fill="#fff" />
              <circle cx="207.5" cy="-19" r="4.6" fill="#fff" />
              <circle cx="195" cy="-7" r="3.2" fill="#fff" />
              <circle cx="205" cy="-7" r="3.2" fill="#fff" />
              <circle cx="192.5" cy="-19" r="2.8" fill="var(--ink)" />
              <circle cx="207.5" cy="-19" r="2.8" fill="var(--ink)" />
              <path d="M195-14c2-4 8-4 10 0l-5 6Z" fill="var(--beak)" />
            </g>
            <g style={{ transform: `translateY(${y(now?.high ?? 0.85)}px)` }} className="glide" fill="#fff">
              <rect x="134" y="-30" width="132" height="30" rx="15" />
              <circle cx="164" cy="-26" r="19" />
              <circle cx="196" cy="-32" r="24" />
              <circle cx="232" cy="-26" r="20" />
            </g>
          </>
        ) : (
          <>
            <path d="M-10 205C80 185 320 185 410 205V260H-10Z" fill="var(--leaf-soft)" />
            <line x1="0" x2="400" y1={y(0.62)} y2={y(0.62)} stroke="#fff" strokeWidth="3" strokeDasharray="4 10" strokeLinecap="round" />
            <g style={{ transform: `translateY(${y(now?.high ?? 0.05)}px)` }} className="glide">
              <path d="M200 26q-14 26 4 50t-4 50" fill="none" stroke="var(--ink)" strokeWidth="2" />
              <path d="M200-26 224 0 200 28 176 0Z" fill="var(--coral)" stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
              <path d="M200-26V28M176 0h48" stroke="var(--ink)" strokeWidth="2" />
            </g>
          </>
        )}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
