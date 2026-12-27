import type { AppState } from "./types";

/** Who's playing, for a child who can't read names yet. */
export const FACES = ["🦊", "🐼", "🦁", "🐙", "🦄", "🐯", "🐰", "🐵"];

/** The first animal nobody here has yet. */
export const freeFace = (kids: AppState[]): string => FACES.find((f) => !kids.some((k, i) => faceOf(k, i) === f)) ?? FACES[kids.length % FACES.length];
export const faceOf = (k: AppState, i: number): string => k.child?.face ?? FACES[i % FACES.length];
