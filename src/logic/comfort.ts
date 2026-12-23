import { useSyncExternalStore } from "react";

/** How the screen looks and moves. Not about a child, so it stays when their data is deleted. */
export interface Comfort { big: boolean; calm: boolean; contrast: boolean }
const KEY = "tui-comfort-v1";

const read = (): Comfort => {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<Comfort>;
    return { big: x.big === true, calm: x.calm === true, contrast: x.contrast === true };
  } catch {
    return { big: false, calm: false, contrast: false };
  }
};
let state = read();
const listeners = new Set<() => void>();
const show = () => {
  for (const k of ["big", "calm", "contrast"] as const) document.documentElement.toggleAttribute(`data-${k}`, state[k]);
};
export const startComfort = show;
export function setComfort(c: Partial<Comfort>) {
  state = { ...state, ...c };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Works for this visit.
  }
  show();
  listeners.forEach((f) => f());
}
export const useComfort = () => useSyncExternalStore((f) => (listeners.add(f), () => void listeners.delete(f)), () => state);
/** For movement that scripts start, which a style sheet can't stop. */
export const isCalm = () => state.calm || matchMedia("(prefers-reduced-motion: reduce)").matches;
