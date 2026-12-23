import { CUES } from "../logic/content";
import type { Homework } from "../logic/share";
import { firstStep } from "../logic/sounds";
import { LEVEL_NAMES, SOUND_LABEL } from "../logic/types";

/** The assignment in plain words, the same for the therapist, the family and the printed sheet. */
export function HomeworkView({ h }: { h: Homework }) {
  return (
    <div className="stack">
      {h.sounds.map((x) => (
        <article key={x.s} className="sound-row">
          <span className={SOUND_LABEL[x.s].length > 3 ? "letter wide" : "letter"}>{SOUND_LABEL[x.s]}</span>
          <div>
            <strong>{x.l ? LEVEL_NAMES[x.l] : firstStep(x.s)} level</strong>
            <p>{CUES[x.s].how}</p>
            {x.w.length > 0 && <p><strong>Words:</strong> {x.w.join(", ")}</p>}
          </div>
        </article>
      ))}
      <p>{h.rounds} {h.rounds === 1 ? "round" : "rounds"} of each sound a day, {h.days} {h.days === 1 ? "day" : "days"} a week.{h.hold && " Tui keeps this level until the next homework."}</p>
      {h.note && <p className="from-therapist plain-note">“{h.note}”</p>}
    </div>
  );
}

/** Paper copy, for families without a tablet. Hidden on screen. */
export const PrintSheet = ({ h, name }: { h: Homework; name: string }) => (
  <div className="print-sheet" aria-hidden="true">
    <h1>Speech homework{name && ` for ${name}`}</h1>
    <HomeworkView h={h} />
    <table>
      <thead><tr>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <th key={d}>{d}</th>)}</tr></thead>
      <tbody><tr>{Array.from({ length: 7 }, (_, i) => <td key={i}>☐</td>)}</tr></tbody>
    </table>
    <p>Answer what your child says first. Mention a clear sound second, and leave the unclear ones alone.</p>
  </div>
);
