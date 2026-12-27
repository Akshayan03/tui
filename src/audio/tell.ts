import { getState } from "../logic/store";
import type { Child } from "../logic/types";
import { chime, speak } from "./voice";

/** Most children read well enough to follow the screen by 8. Until then Tui says it too, unless the family chose. */
export const readsAloud = (child: Child | null): boolean => child !== null && (child.aloud ?? child.age < 8);

/** Says what the screen says, for a child who can't read it yet. */
export function tell(text: string, sound?: Parameters<typeof chime>[0]) {
  if (!readsAloud(getState().child)) return;
  if (sound) chime(sound);
  void speak(text, { rate: 0.95, after: sound ? 450 : 0 });
}
