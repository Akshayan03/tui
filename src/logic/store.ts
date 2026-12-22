import { useSyncExternalStore } from "react";
import { deleteAllClips } from "./clips";
import type { AppState, LadderStep, Trial } from "./types";

// From before the app was renamed. Changing it would hide data already saved.
const KEY = "hoomi-v1";

export const DEFAULT_LADDER: LadderStep[] = [
  { id: "l1", text: "Tell a pet or a toy about my day" },
  { id: "l2", text: "Ask someone at home a question" },
  { id: "l3", text: "Tell a joke at dinner" },
  { id: "l4", text: "Say hi to a neighbor" },
  { id: "l5", text: "Order my own food" },
  { id: "l6", text: "Answer a question in class" },
  { id: "l7", text: "Tell a friend that I stutter" },
];

const empty = (): AppState => ({
  version: 1, child: null, permissions: null, voice: null, levels: { r: 0, s: 0, l: 0, th: 0 },
  trials: [], talks: [], ladder: DEFAULT_LADDER, packs: [], notes: [], therapistMessage: "", checks: [], skippedCheck: false,
});

function read(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === 1) {
        // Only an exact yes counts, so data saved before AI had two switches starts with both off.
        const p = parsed.permissions;
        const permissions = p && { consentAt: p.consentAt, keepClips: p.keepClips === true, aiTalk: p.aiTalk === true, aiWriting: p.aiWriting === true };
        return { ...empty(), ...parsed, permissions };
      }
    }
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
    // Storage full or blocked. Practice still works for this visit.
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
    trials: s.trials.filter(fresh), talks: s.talks.filter(fresh), notes: s.notes.filter(fresh),
    checks: s.checks.filter((c, i) => fresh(c) || i === s.checks.length - 1),
  };
}

export async function deleteEverything() {
  await deleteAllClips();
  state = empty();
  localStorage.removeItem(KEY);
  listeners.forEach((f) => f());
}

export const newId = () => crypto.randomUUID();

/** True while the family is only looking around with invented data. */
export const isSample = (s: AppState): boolean => s.trials.some((t) => t.id.startsWith("sample-"));
