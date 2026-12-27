import { useSyncExternalStore } from "react";
import { CLIP_DAYS, deleteClips } from "./clips";
import { ladderFor } from "./needs";
import { onOtherTab, Slot } from "./slot";
import { SOUNDS, type AppState, type Level, type Sound, type Trial } from "./types";

// From before the app was renamed. Changing it would hide data already saved.
const KEY = "hoomi-v1";

export const startingLevels = () => Object.fromEntries(SOUNDS.map((s) => [s, 0])) as Record<Sound, Level>;

const empty = (): AppState => ({
  version: 1, kid: "", child: null, permissions: null, voice: null, levels: startingLevels(),
  trials: [], talks: [], ladder: ladderFor(["stutter"]), myWords: [], packs: [], notes: [], therapistMessage: "", checks: [], skippedCheck: false,
  homework: null, shareId: "", guesses: [], tree: { flowers: 0, day: "", today: 0 },
});

/** Children saved before there could be more than one are told apart by the moment they were set up. */
const kidOf = (s: AppState): string => s.kid || (s.permissions ? `k${s.permissions.consentAt}` : "");

/** Brings data saved by an older version up to date. */
function fromSaved(parsed: AppState): AppState {
  // Only an exact yes counts, so data saved before AI had two switches starts with both off.
  const p = parsed.permissions;
  const permissions = p && { consentAt: p.consentAt, keepClips: p.keepClips === true, aiTalk: p.aiTalk === true, aiWriting: p.aiWriting === true };
  // Older data knew only about stuttering, and only four sounds.
  const old = parsed.child as (AppState["child"] & { stutters?: boolean }) | null;
  const child = old && { ...old, needs: old.needs ?? (old.stutters ? ["stutter" as const] : []) };
  const checks = (parsed.checks ?? []).map((c) => ({ ...c, plan: { ...c.plan, needs: c.plan.needs ?? ((c.plan as { stutter?: boolean }).stutter ? ["stutter" as const] : []), unheard: c.plan.unheard ?? 0 } }));
  return { ...empty(), ...parsed, kid: kidOf(parsed), permissions, child, checks, levels: { ...startingLevels(), ...parsed.levels } };
}

const parseOne = (raw: string | null): AppState => {
  try {
    const parsed = JSON.parse(raw ?? "null") as AppState | null;
    if (parsed?.version === 1) return fromSaved(parsed);
  } catch {
    // Unreadable: start fresh rather than fail to open.
  }
  return empty();
};
const parseOthers = (raw: string | null): AppState[] => {
  try {
    const parsed = JSON.parse(raw ?? "[]") as AppState[] | null;
    return Array.isArray(parsed) ? parsed.filter((s) => s?.version === 1 && s.child).map(fromSaved) : [];
  } catch {
    return [];
  }
};

/** The child who is playing. */
const slot = new Slot(KEY, parseOne);
/** Brothers and sisters on the same device, each with everything of their own. */
const parked = new Slot("tui-others-v1", parseOthers);

const listeners = new Set<() => void>();
let kids: AppState[] | null = null;
const tell = () => {
  kids = null;
  listeners.forEach((f) => f());
};
onOtherTab(tell);

export const getState = () => slot.value;

const others = () => parked.value.filter((s) => s.kid !== slot.value.kid);
const sync = () => {
  const [mine, theirs] = [slot.sync(), parked.sync()];
  if (mine || theirs) tell();
};

/** Every child on this device, in the order they were set up. */
export const getKids = (): AppState[] =>
  (kids ??= [...others(), ...(slot.value.child ? [slot.value] : [])].sort((a, b) => (a.permissions?.consentAt ?? 0) - (b.permissions?.consentAt ?? 0)));
export const useKids = (): AppState[] => useSyncExternalStore(listen, getKids);

export function update(change: (s: AppState) => Partial<AppState>) {
  sync();
  const next = { ...slot.value, ...change(slot.value) };
  if (!slot.save(next)) {
    // Storage full or blocked. Practice still works for this visit. If it is full, the last three months matter more than
    // the year before, so make room once and try again.
    const recent = next.trials.filter((t) => t.t > Date.now() - 90 * 86_400_000);
    if (recent.length < next.trials.length && !slot.save({ ...next, trials: recent })) slot.value = next;
  }
  tell();
}

/**
 * Hands the device to another child. The one playing is put away first and only then replaced, so a page closed halfway
 * leaves a spare copy, never a missing child. Returns false, with nothing changed, if there is no room.
 */
function hand(next: AppState): boolean {
  const [now, before] = [slot.value, parked.value];
  const away = now.child && !isSample(now) && now.kid !== next.kid ? [...others(), now] : others();
  if (!parked.save(away)) {
    parked.value = before;
    return false;
  }
  if (!slot.save(next)) {
    slot.value = now;
    parked.save(before);
    return false;
  }
  parked.save(away.filter((s) => s.kid !== next.kid));
  tell();
  return true;
}

export function switchTo(kid: string): boolean {
  sync();
  if (kid === slot.value.kid) return true;
  const next = others().find((s) => s.kid === kid);
  return next !== undefined && hand(next);
}

/** Starts a new child. Anyone already here is kept. */
export function beginChild(first: Partial<AppState>): boolean {
  sync();
  const next = { ...empty(), ...first, kid: newId() };
  // With nobody else to protect, Tui works without storage, for this visit.
  if (!slot.value.child || isSample(slot.value)) {
    slot.save(next);
    tell();
    return true;
  }
  return hand(next);
}

function listen(f: () => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

export const useApp = (): AppState =>
  useSyncExternalStore(listen, getState);

export const updateTrial = (id: string, change: Partial<Trial>) =>
  update((s) => ({ trials: s.trials.map((t) => (t.id === id ? { ...t, ...change } : t)) }));

/** Practice results are kept for a year. Recordings go sooner (see clips.ts). */
export const KEEP_DAYS = 365;

/** Drops anything past the limit. The latest speech check stays, because the current plan is built on it. */
export function prune(s: AppState, now: number): Partial<AppState> {
  const fresh = (x: { t: number }) => x.t >= now - KEEP_DAYS * 86_400_000;
  // clips.ts deletes recordings by the same clock, so nothing here promises one that is gone.
  const heard = (t: Trial) => (t.hasClip && t.t < now - CLIP_DAYS * 86_400_000 ? { ...t, hasClip: false } : t);
  return {
    trials: s.trials.filter(fresh).map(heard), talks: s.talks.filter(fresh), notes: s.notes.filter(fresh), guesses: s.guesses.filter(fresh),
    checks: s.checks.filter((c, i) => fresh(c) || i === s.checks.length - 1),
  };
}

/** Every child's old results go on time, whoever is playing. */
export function tidy(now: number) {
  sync();
  if (parked.value.length) parked.save(others().map((s) => ({ ...s, ...prune(s, now) })));
  update((s) => prune(s, now));
}

/** Recordings that belong to a child who isn't playing. */
const keptByOthers = (id: string) => others().some((s) => s.trials.some((t) => t.id === id) || s.checks.some((c) => id.startsWith(`check-${c.id}-`)));
/** Deletes this child's recordings, and any that belong to nobody. */
export const deleteMyClips = () => {
  sync();
  return deleteClips((id) => !keptByOthers(id));
};

/** Forgets the child who is playing. If there is a brother or sister, they are up next. */
export function deleteChildData() {
  sync();
  const [next, ...rest] = others();
  if (next) slot.save(next);
  else slot.clear(empty());
  if (rest.length) parked.save(rest);
  else parked.clear([]);
  tell();
}
export async function deleteChild() {
  await deleteMyClips();
  deleteChildData();
}

/**
 * Opens a backup on this device. A child who is already here is replaced, and anyone else stays. Recordings are not in
 * it, and another microphone needs its own warm-up.
 */
export function restore(saved: AppState[]): boolean {
  sync();
  let fine = true;
  for (const one of [...saved].reverse()) {
    const s = fromSaved(one);
    const next = { ...s, voice: null, trials: s.trials.map((t) => (t.hasClip ? { ...t, hasClip: false } : t)) };
    fine = hand(next) && fine;
  }
  return fine;
}
/** Whether opening a backup would replace someone. */
export const isHere = (s: AppState) => getKids().some((k) => !isSample(k) && k.kid === kidOf(s));

export const newId = () => crypto.randomUUID();

/** Starts the demo from the same place every time. Never touches a real family's data. */
export function startDemo(sample: Partial<AppState>) {
  sync();
  if (slot.value.child && !isSample(slot.value)) return false;
  update(() => ({ ...empty(), ...sample }));
  return true;
}

/** True while the family is only looking around with invented data. */
export const isSample = (s: AppState): boolean => s.trials.some((t) => t.id.startsWith("sample-"));
