import { useSyncExternalStore } from "react";
import { deleteAllClips } from "./clips";
import { ladderFor } from "./needs";
import { SOUNDS, type AppState, type Level, type Sound, type Trial } from "./types";

// From before the app was renamed. Changing it would hide data already saved.
const KEY = "hoomi-v1";

export const startingLevels = () => Object.fromEntries(SOUNDS.map((s) => [s, 0])) as Record<Sound, Level>;

const empty = (): AppState => ({
  version: 1, child: null, permissions: null, voice: null, levels: startingLevels(),
  trials: [], talks: [], ladder: ladderFor(["stutter"]), myWords: [], packs: [], notes: [], therapistMessage: "", checks: [], skippedCheck: false,
  homework: null, shareId: "", guesses: [], tree: { flowers: 0, day: "", today: 0 },
});

/** Brings data saved by an older version up to date. */
function fromSaved(parsed: AppState): AppState {
  // Only an exact yes counts, so data saved before AI had two switches starts with both off.
  const p = parsed.permissions;
  const permissions = p && { consentAt: p.consentAt, keepClips: p.keepClips === true, aiTalk: p.aiTalk === true, aiWriting: p.aiWriting === true };
  // Older data knew only about stuttering, and only four sounds.
  const old = parsed.child as (AppState["child"] & { stutters?: boolean }) | null;
  const child = old && { ...old, needs: old.needs ?? (old.stutters ? ["stutter" as const] : []) };
  const checks = (parsed.checks ?? []).map((c) => ({ ...c, plan: { ...c.plan, needs: c.plan.needs ?? ((c.plan as { stutter?: boolean }).stutter ? ["stutter" as const] : []), unheard: c.plan.unheard ?? 0 } }));
  return { ...empty(), ...parsed, permissions, child, checks, levels: { ...startingLevels(), ...parsed.levels } };
}

function read(): AppState {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "null") as AppState | null;
    if (parsed?.version === 1) return fromSaved(parsed);
  } catch {
    // Unreadable or blocked storage: start fresh rather than fail to open.
  }
  return empty();
}

let state = read();
const listeners = new Set<() => void>();

export const getState = () => state;

export function update(change: (s: AppState) => Partial<AppState>) {
  state = { ...state, ...change(state) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked. Practice still works for this visit. If it is full, the last three months matter more than
    // the year before, so make room once and try again.
    const recent = state.trials.filter((t) => t.t > Date.now() - 90 * 86_400_000);
    if (recent.length < state.trials.length)
      try {
        localStorage.setItem(KEY, JSON.stringify({ ...state, trials: recent }));
        state = { ...state, trials: recent };
      } catch {
        // Blocked altogether.
      }
  }
  listeners.forEach((f) => f());
}

export const useApp = (): AppState =>
  useSyncExternalStore((f) => {
    listeners.add(f);
    return () => listeners.delete(f);
  }, getState);

export const updateTrial = (id: string, change: Partial<Trial>) =>
  update((s) => ({ trials: s.trials.map((t) => (t.id === id ? { ...t, ...change } : t)) }));

/** Practice results are kept for a year. Recordings go sooner (see clips.ts). */
export const KEEP_DAYS = 365;

/** Drops anything past the limit. The latest speech check stays, because the current plan is built on it. */
export function prune(s: AppState, now: number): Partial<AppState> {
  const fresh = (x: { t: number }) => x.t >= now - KEEP_DAYS * 86_400_000;
  return {
    trials: s.trials.filter(fresh), talks: s.talks.filter(fresh), notes: s.notes.filter(fresh), guesses: s.guesses.filter(fresh),
    checks: s.checks.filter((c, i) => fresh(c) || i === s.checks.length - 1),
  };
}

export async function deleteEverything() {
  await deleteAllClips();
  state = empty();
  localStorage.removeItem(KEY);
  listeners.forEach((f) => f());
}

/** Opens a backup on this device. Recordings are not in it, and another microphone needs its own warm-up. */
export const restore = (saved: AppState) =>
  update(() => {
    const s = fromSaved(saved);
    return { ...s, voice: null, trials: s.trials.map((t) => (t.hasClip ? { ...t, hasClip: false } : t)) };
  });

export const newId = () => crypto.randomUUID();

/** Starts the demo from the same place every time. Never touches a real family's data. */
export function startDemo(sample: Partial<AppState>) {
  if (state.child && !isSample(state)) return false;
  update(() => ({ ...empty(), ...sample }));
  return true;
}

/** True while the family is only looking around with invented data. */
export const isSample = (s: AppState): boolean => s.trials.some((t) => t.id.startsWith("sample-"));
