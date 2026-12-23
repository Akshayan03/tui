import { firstStep, inWords } from "../logic/sounds";
import { LEVEL_NAMES, LEVELS, SOUND_LABEL, type Level, type Sound } from "../logic/types";

const NOW: Record<Level, (s: string) => string> = {
  0: (s) => `Working on ${s} by itself.`,
  1: (s) => `Joining ${s} to a vowel, like a tiny piece of a word.`,
  2: (s) => `Saying ${s} in single words.`,
  3: (s) => `Saying ${s} in short phrases.`,
  4: (s) => `Saying ${s} in whole sentences. Everyday talking comes next.`,
};

/** Where a sound is on its way to everyday talking. A place on a path, because a percentage alone drops at every step up. */
export function Journey({ sound, level, percent, decided, guess, waiting = null }: { sound: Sound; level: Level; percent: number | null; decided: number; guess: [number, number]; waiting?: number | null }) {
  const label = SOUND_LABEL[sound];
  return (
    <div className="journey">
      <span className={label.length > 3 ? "letter wide" : "letter"} aria-hidden="true">{label}</span>
      <div>
        <ol aria-label={`${label}: ${level + 1} of ${LEVELS.length} steps, now at ${LEVEL_NAMES[level].toLowerCase()}`}>
          {LEVELS.map((l) => <li key={l} className={l < level ? "past" : l === level ? "here" : ""} aria-current={l === level ? "step" : undefined}><span className="stop" aria-hidden="true" />{l ? LEVEL_NAMES[l] : firstStep(sound)}</li>)}
        </ol>
        {waiting !== null ? <p>Waiting until {waiting}. Most children get {inWords(sound)} on their own by then.</p> : (
          <>
            <p><strong>{NOW[level](inWords(sound))}</strong></p>
            <p className="muted">{percent === null ? "Not enough tries at this step yet to say more." : `${percent}% on target this week, from ${decided} tries. ${percent >= 75 ? "Nearly ready for the next step." : percent >= 50 ? "This is the useful middle: hard enough to learn from." : "Still new. Short and often works best."}`}</p>
            {guess[1] > 0 && <p className="muted">In the Guess Game, a listener who didn't know the word heard it right {guess[0]} of {guess[1]} times.</p>}
          </>
        )}
      </div>
    </div>
  );
}
