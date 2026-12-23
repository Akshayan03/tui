import { useState } from "react";
import { DAILY_TRIALS, BLOCK } from "../logic/chain";
import type { Suggestion } from "../logic/caseload";
import { EXPECTED_BY } from "../logic/norms";
import { newCode, sortWords, type Homework } from "../logic/share";
import { themesFor, themeWords } from "../logic/themes";
import { LEVELS, LEVEL_NAMES, SOUND_LABEL, SOUNDS, type Level, type Sound } from "../logic/types";
import { Toggle } from "../ui/bits";
import { Icon } from "../ui/Icon";

/** Starts near 24 tries a day however many sounds there are. */
const ROUNDS = [6, 6, 3, 2];

type Row = Homework["sounds"][number];

function Stepper({ label, value, set, min, max }: { label: string; value: number; set: (n: number) => void; min: number; max: number }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" className="icon-btn" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => set(value - 1)}><Icon name="minus" /></button>
      <output>{value}</output>
      <button type="button" className="icon-btn" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => set(value + 1)}><Icon name="plus" /></button>
    </div>
  );
}

/** Next week's practice in under a minute: it opens filled in, and every part can be changed. */
export function HomeworkEditor({ id, age, last, suggested, done, label }: { id?: string; age: number; last: Homework | null; suggested: Suggestion[]; done: (h: Homework) => void; label: string }) {
  const [rows, setRows] = useState<Row[]>(() => suggested.slice(0, 3).map((x) => ({ s: x.sound, l: x.level, w: last?.sounds.find((y) => y.s === x.sound)?.w ?? [] })));
  const [rounds, setRounds] = useState(last?.rounds ?? ROUNDS[Math.min(suggested.length, 3)]);
  const [days, setDays] = useState(last?.days ?? 3);
  const [hold, setHold] = useState(last?.hold ?? false);
  const [note, setNote] = useState("");
  const change = (s: Sound, c: Partial<Row>) => setRows(rows.map((r) => (r.s === s ? { ...r, ...c } : r)));
  const tries = rows.length * rounds * BLOCK;
  return (
    <form className="stack homework" onSubmit={(e) => (e.preventDefault(), done({ v: 1, id: id ?? newCode(), t: Date.now(), sounds: rows, rounds, days, hold, note: note.trim() }))}>
      {rows.map((r) => (
        <SoundRow key={r.s} row={r} why={suggested.find((x) => x.sound === r.s && x.level === r.l)?.why} early={age < EXPECTED_BY[r.s]} age={age}
          change={(c) => change(r.s, c)} remove={() => setRows(rows.filter((x) => x.s !== r.s))} />
      ))}
      {rows.length < 3 && (
        <label className="field">Add a sound
          <select value="" onChange={(e) => setRows([...rows, { s: e.target.value as Sound, l: 0, w: [] }])}>
            <option value="" disabled>Choose…</option>
            {SOUNDS.filter((s) => !rows.some((r) => r.s === s)).map((s) => <option key={s} value={s}>{SOUND_LABEL[s]}</option>)}
          </select>
        </label>
      )}
      <div className="row">
        <Stepper label="Rounds a day" value={rounds} set={setRounds} min={1} max={8} />
        <Stepper label="Days a week" value={days} set={setDays} min={1} max={7} />
      </div>
      <p className="muted">{tries ? `About ${tries} tries a day${tries > DAILY_TRIALS ? `. Tui stops at ${DAILY_TRIALS}` : ""}.` : "Add at least one sound."}</p>
      <Toggle on={hold} set={setHold} title="Hold this level">Tui won't move them up or down until your next homework.</Toggle>
      <label className="field">Message for the child (optional)
        <input maxLength={160} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Loved your frog story!" />
        <small className="muted">Leave out names and anything private. It travels inside the link.</small>
      </label>
      <button className="btn" disabled={!rows.length}>{label}</button>
    </form>
  );
}

function SoundRow({ row, why, early, age, change, remove }: { row: Row; why?: string; early: boolean; age: number; change: (c: Partial<Row>) => void; remove: () => void }) {
  const [typed, setTyped] = useState("");
  const [bad, setBad] = useState<{ text: string; why: string }[]>([]);
  const label = SOUND_LABEL[row.s];
  const add = (text: string) => {
    const out = sortWords(row.s, [...row.w, text].join(","));
    change({ w: out.good });
    setBad(out.bad);
  };
  return (
    <fieldset className="hw-sound">
      <legend className="sr">{label}</legend>
      <div className="row">
        <span className={label.length > 3 ? "letter wide" : "letter"} aria-hidden="true">{label}</span>
        <div className="segments" role="radiogroup" aria-label={`Level for ${label}`}>
          {LEVELS.map((l: Level) => <button type="button" key={l} role="radio" aria-checked={row.l === l} onClick={() => change({ l })}>{LEVEL_NAMES[l]}</button>)}
        </div>
        <button type="button" className="icon-btn" aria-label={`Remove ${label}`} onClick={remove}><Icon name="close" /></button>
      </div>
      {why && <p className="muted">{why}</p>}
      {early && <p className="muted">Most children have {label} by {EXPECTED_BY[row.s]}. At {age}, that is your call.</p>}
      {row.w.length > 0 && <div className="chips">{row.w.map((w) => <button type="button" key={w} className="chip small" aria-label={`Remove ${w}`} onClick={() => change({ w: row.w.filter((x) => x !== w) })}>{w} <Icon name="close" size={14} /></button>)}</div>}
      <details>
        <summary>Add your own words</summary>
        <div className="row">
          <label className="field grow"><span className="sr">Words for {label}</span>
            <input value={typed} placeholder="robot, a red hat" onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(typed); setTyped(""); } }} />
          </label>
          <button type="button" className="btn quiet" disabled={!typed.trim()} onClick={() => (add(typed), setTyped(""))}>Add</button>
        </div>
        <div className="chips">{themesFor(row.s).map((t) => <button type="button" key={t} className="chip small" onClick={() => add(themeWords(t, row.s).join(","))}><Icon name="plus" size={14} /> {t}</button>)}</div>
        {bad.length > 0 && <ul className="bad-words" role="status">{bad.map((b) => <li key={b.text}><strong>{b.text}</strong>: {b.why}</li>)}</ul>}
      </details>
    </fieldset>
  );
}
