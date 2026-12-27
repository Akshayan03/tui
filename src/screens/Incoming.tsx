import { useState } from "react";
import { addCase, fileReport, getCases, updateCase, useCases } from "../logic/caseload";
import { applyHomework, readHomework, readReport, type Homework, type Report } from "../logic/share";
import { faceOf } from "../logic/faces";
import { isSample, switchTo, update, useKids } from "../logic/store";
import { SOUND_LABEL } from "../logic/types";
import { howToKeep } from "../logic/keep";
import { KeepHint } from "../ui/Backup";
import { Icon } from "../ui/Icon";
import { HomeworkView } from "../ui/HomeworkView";
import { day } from "../ui/bits";
import { Tui } from "../ui/Tui";
import { answered } from "./Who";

/** Moves on without leaving the contents of the link in the address bar or the back button. */
const leave = (view: string) => (location.replace(`#${view}`), window.scrollTo(0, 0));

const WAITING = "homework";
/** Homework opened before Tui was set up on this device. Setup picks it up at the end. */
export const waitingHomework = (): Homework | null => readHomework(sessionStorage.getItem(WAITING) ?? "");
export const clearWaiting = () => sessionStorage.removeItem(WAITING);

const Broken = () => (
  <main className="adult narrow">
    <h1>This link is incomplete</h1>
    <p>It may have been cut off on the way. Ask for it to be sent again.</p>
    <button className="btn" onClick={() => leave("home")}>Go home</button>
  </main>
);

export function HomeworkIn({ code }: { code: string }) {
  const kids = useKids().filter((k) => !isSample(k));
  const [copied, setCopied] = useState(false);
  const h = readHomework(code);
  if (!h) return <Broken />;
  // A therapist's code for one child stays the same from week to week, so it says whose homework this is.
  const known = kids.find((k) => k.homework?.id === h.id || k.shareId === h.id);
  const choices = known ? [known] : kids;
  const use = (kid: string) => {
    if (!switchTo(kid)) return;
    update((s) => applyHomework(s, h));
    answered();
    leave("home");
  };
  const fresh = () => (sessionStorage.setItem(WAITING, code), leave(kids.length ? "new" : "home"));
  return (
    <main className="adult narrow">
      <Tui mood="happy" size={110} />
      <h1>Homework from your therapist</h1>
      <HomeworkView h={h} />
      <p className="muted">Anyone can make a link like this, so only accept one your own therapist sent.</p>
      <div className="row">
        {choices.map((k) => <button key={k.kid} className="btn" onClick={() => use(k.kid)}>{kids.length > 1 && <span aria-hidden="true">{faceOf(k, kids.indexOf(k))}</span>} Use this for {k.child!.nickname}</button>)}
        {!kids.length && <button className="btn" onClick={fresh}>Set up Tui with this</button>}
        {kids.length > 0 && !known && <button className="btn quiet" onClick={fresh}><Icon name="plus" /> It's for another child</button>}
        <button className="btn quiet" onClick={() => leave("home")}>Not now</button>
      </div>
      {howToKeep() === "ios" && (
        <section>
          <h2>Is Tui on your home screen?</h2>
          <p>Codes always open here in the browser. Copy this and paste it in the Tui you use.</p>
          <button className="btn quiet" onClick={() => void navigator.clipboard.writeText(location.href).then(() => setCopied(true))}><Icon name={copied ? "check" : "copy"} /> {copied ? "Copied" : "Copy homework"}</button>
          {!kids.length && <KeepHint started={false} />}
        </section>
      )}
      {choices.some((k) => k.homework) && <p className="muted">This replaces the homework you have now. Practice so far is kept.</p>}
    </main>
  );
}

export function ReportIn({ code }: { code: string }) {
  const cases = useCases();
  const r = readReport(code);
  const [label, setLabel] = useState("");
  const [age, setAge] = useState(7);
  if (!r) return <Broken />;
  const owner = cases.find((c) => c.id === r.id);
  const file = () => (fileReport(r), leave(`therapist/${r.id}`));
  return (
    <main className="adult narrow">
      <h1>Practice report</h1>
      <Numbers r={r} />
      {owner ? (
        <button className="btn" onClick={file}>Add to {owner.label}</button>
      ) : (
        <form className="stack" onSubmit={(e) => {
          e.preventDefault();
          addCase({ id: r.id, label: label.trim(), age, addedAt: Date.now(), homework: null, reports: [] });
          file();
        }}>
          <p>This one isn't matched to a child on this device yet.</p>
          {getCases().filter((c) => !c.reports.length && !c.sample).map((c) => (
            <button type="button" key={c.id} className="btn quiet" onClick={() => {
              // The family practices under the code in this report, so this child takes it on.
              updateCase(c.id, { id: r.id, homework: c.homework && { ...c.homework, id: r.id } });
              file();
            }}>It's {c.label}</button>
          ))}
          <div className="row">
            <label className="field grow">Initials<input required maxLength={12} value={label} onChange={(e) => setLabel(e.target.value)} autoComplete="off" /></label>
            <label className="field">Age<select value={age} onChange={(e) => setAge(Number(e.target.value))}>{Array.from({ length: 16 }, (_, i) => i + 3).map((a) => <option key={a}>{a}</option>)}</select></label>
          </div>
          <button className="btn">Add as a new child</button>
        </form>
      )}
    </main>
  );
}

const Numbers = ({ r }: { r: Report }) => (
  <section className="summary">
    <p>{r.days} {r.days === 1 ? "day" : "days"}, {r.minutes} minutes in the week to {day(r.t)}.</p>
    <ul>{r.sounds.map((x) => <li key={x.s}>{SOUND_LABEL[x.s]}: {x.w} tries{x.p !== null && `, ${x.p}% on target`}{x.g[1] > 0 && `, understood ${x.g[0]} of ${x.g[1]} in the Guess Game`}</li>)}</ul>
  </section>
);
