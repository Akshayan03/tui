import { useState } from "react";
import { setSampleCases } from "../logic/caseload";
import { EXPECTED_BY, NO_FLAGS, readiness, referralReasons, type Flags } from "../logic/norms";
import { ladderFor, NEEDS } from "../logic/needs";
import { howToKeep } from "../logic/keep";
import { inWords } from "../logic/sounds";
import { applyHomework } from "../logic/share";
import { FACES, freeFace } from "../logic/faces";
import { beginChild, update, useKids } from "../logic/store";
import { SOUND_LABEL, type Child } from "../logic/types";
import { KeepHint, OpenBackup, PasteHomework } from "../ui/Backup";
import { AiChoices, go, NeedPicker, SoundPicker, Toggle, type AiUse } from "../ui/bits";
import { openDemo } from "../ui/DemoBar";
import { Icon } from "../ui/Icon";
import { Tui } from "../ui/Tui";
import { clearWaiting, waitingHomework } from "./Incoming";
import { Privacy } from "./Privacy";
import { answered } from "./Who";

/** `another` adds a brother or sister beside the children already here. */
export function Setup({ another = false }: { another?: boolean }) {
  const kids = useKids();
  const homework = waitingHomework();
  const [step, setStep] = useState(homework || another ? 0 : -1);
  const [child, setChild] = useState<Child>(() => ({ nickname: "", face: freeFace(kids), age: 7, sounds: homework?.sounds.map((x) => x.s) ?? [], needs: [], interests: "", hasTherapist: homework !== null }));
  const [flags, setFlags] = useState<Flags>(NO_FLAGS);
  const [keepClips, setKeepClips] = useState(false);
  const [ai, setAi] = useState<AiUse>({ aiTalk: false, aiWriting: false });
  const [guardian, setGuardian] = useState(false);
  const [reading, setReading] = useState(false);
  const [full, setFull] = useState(false);
  const start = () => {
    if (!beginChild({ child, ladder: ladderFor(child.needs), permissions: { consentAt: Date.now(), keepClips, ...ai } })) return setFull(true);
    // Started from inside the demo: its invented children must not stay in a real list.
    setSampleCases([]);
    if (homework) {
      update((s) => applyHomework(s, homework));
      clearWaiting();
    }
    answered();
    go("home");
  };
  const leave = () => {
    if (!another) return setStep(-1);
    clearWaiting();
    go("home");
  };
  const set = (c: Partial<Child>) => setChild((old) => ({ ...old, ...c }));
  const flag = (f: Partial<Flags>) => setFlags((old) => ({ ...old, ...f }));

  const reasons = referralReasons(child, flags);
  const waiting = child.sounds.filter((s) => readiness(s, child.age) === "wait");
  // One question at a time, and no page that has nothing to say.
  const pages = ["who", ...(homework ? [] : ["sounds"]), "notice", ...(reasons.length || waiting.length || child.needs.length ? ["start"] : []), "choices"];
  const page = pages[step];
  const turn = (to: number) => (to < 0 ? leave() : setStep(to), window.scrollTo(0, 0));
  const next = () => turn(step + 1);
  const dots = <div className="steps" role="img" aria-label={`Step ${step + 1} of ${pages.length}`}>{pages.map((p, i) => <span key={p} className={i <= step ? "on" : ""} />)}</div>;
  const buttons = (type: "button" | "submit" = "button") => (
    <div className="row"><button type={type} className="btn" onClick={type === "button" ? next : undefined}>Continue</button><button type="button" className="btn quiet" onClick={() => turn(step - 1)}>{another && step === 0 ? "Cancel" : "Back"}</button></div>
  );

  if (reading) return <Privacy back={() => setReading(false)} />;
  if (step < 0)
    return (
      <main className="welcome">
        <div className="welcome-art"><Tui mood="talking" size={300} /></div>
        <div className="stack">
          <h1>Speech practice kids can see.</h1>
          <p className="lede">Your therapist picks the homework. Tui (say “too-ee”) makes it a game, and shows them how it went.</p>
          <div className="row">
            <button className="btn big" onClick={() => setStep(0)}>Set up for my child</button>
            <button className="btn quiet" onClick={() => openDemo()}><Icon name="play" /> See the demo</button>
          </div>
          <button className="link" onClick={() => go("therapist")}><Icon name="clipboard" /> I'm a therapist</button>
          <details className="bring">
            <summary>I have a homework link or a backup</summary>
            <div className="stack"><PasteHomework /><OpenBackup /></div>
          </details>
          {howToKeep() === "ios" && <KeepHint started={false} />}
          <p className="muted">For practice between therapy visits. Tui does not diagnose or replace a speech-language pathologist.</p>
          <p><button type="button" className="link" onClick={() => setReading(true)}>What Tui keeps, and for how long</button></p>
        </div>
      </main>
    );

  if (page === "who")
    return (
      <main className="adult narrow">
        {dots}
        <h1>Who's practicing?</h1>
        <form className="stack" onSubmit={(e) => (e.preventDefault(), next())}>
          <label className="field">Nickname<input required maxLength={24} value={child.nickname} onChange={(e) => set({ nickname: e.target.value })} autoComplete="off" /><small className="muted">Stays on this device. A full name is not needed.</small></label>
          <fieldset>
            <legend>Their animal</legend>
            <div className="row faces-small">{FACES.map((f) => <button key={f} type="button" className="face-chip" aria-pressed={child.face === f} aria-label={`Animal ${f}`} onClick={() => set({ face: f })}>{f}</button>)}</div>
          </fieldset>
          <label className="field">Age
            <select value={child.age} onChange={(e) => set({ age: Number(e.target.value) })}>
              {Array.from({ length: 15 }, (_, i) => i + 4).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label className="field">What do they love? (optional)<input maxLength={80} placeholder="robots, frogs, soccer" value={child.interests} onChange={(e) => set({ interests: e.target.value })} /></label>
          {!homework && <label className="check"><input type="checkbox" checked={child.hasTherapist} onChange={(e) => set({ hasTherapist: e.target.checked })} /><span>They already see a speech therapist</span></label>}
          {buttons("submit")}
        </form>
      </main>
    );
  if (page === "sounds")
    return (
      <main className="adult narrow">
        {dots}
        <h1>Any tricky sounds?</h1>
        <p>Tap what you hear at home. Not sure? Leave them all, and Tui will listen for the common ones.</p>
        <div className="stack wide-kids"><SoundPicker value={child.sounds} set={(sounds) => set({ sounds })} /></div>
        {buttons()}
      </main>
    );
  if (page === "notice")
    return (
      <main className="adult narrow">
        {dots}
        <h1>Anything else you notice?</h1>
        <p>Tick any that fit. None is fine.</p>
        <fieldset>
          <legend className="sr">How they talk</legend>
          <NeedPicker value={child.needs} set={(needs) => set({ needs })} />
        </fieldset>
        <fieldset>
          <legend>Good to know before we start</legend>
          <label className="check"><input type="checkbox" checked={flags.hardToUnderstand} onChange={(e) => flag({ hardToUnderstand: e.target.checked })} /><span>People outside the family often can't understand them</span></label>
          <label className="check"><input type="checkbox" checked={flags.hearing} onChange={(e) => flag({ hearing: e.target.checked })} /><span>I wonder about their hearing</span></label>
          <label className="check"><input type="checkbox" checked={flags.lostSkills} onChange={(e) => flag({ lostSkills: e.target.checked })} /><span>They have lost words or skills they used to have</span></label>
          <label className="check"><input type="checkbox" checked={flags.painOrStructure} onChange={(e) => flag({ painOrStructure: e.target.checked })} /><span>Pain, trouble swallowing, or a cleft palate</span></label>
        </fieldset>
        {buttons()}
      </main>
    );
  if (page === "start") {
    const ready = child.sounds.filter((s) => !waiting.includes(s));
    return (
      <main className="adult narrow">
        {dots}
        <h1>Where to start</h1>
        {reasons.length > 0 && (
          <section className="notice">
            <h2>Please see a professional first</h2>
            <ul>{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            <p>In the US, you can ask your public school district in writing for a free speech and language evaluation, even if your child doesn't go to school there. ASHA's ProFind lists private speech-language pathologists. In Canada, ask your school board or your province's children's speech program, or search Speech-Language & Audiology Canada's directory.</p>
          </section>
        )}
        {ready.length > 0 && <section><h2>Ready to practice: {ready.map((s) => SOUND_LABEL[s]).join(", ")}</h2><p>Most children say {ready.length > 1 ? "these" : "this"} clearly by {child.nickname}'s age, so practice makes sense.</p></section>}
        {waiting.length > 0 && (
          <section>
            <h2>Still growing: {waiting.map((s) => SOUND_LABEL[s]).join(", ")}</h2>
            <p>
              {waiting.map((s) => `Most children say ${inWords(s)} clearly by the time they turn ${EXPECTED_BY[s]}.`).join(" ")}{" "}
              {child.hasTherapist ? "Your therapist can still choose to work on it." : "At this age it usually comes on its own, so Tui will not drill it yet."}
            </p>
          </section>
        )}
        {child.needs.length > 0 && (
          <section>
            <h2>What Tui does about the rest</h2>
            <ul>{child.needs.map((n) => <li key={n}><strong>{NEEDS[n].name}:</strong> {NEEDS[n].tui}</li>)}</ul>
          </section>
        )}
        {buttons()}
      </main>
    );
  }

  return (
    <main className="adult narrow">
      {dots}
      <h1>Your choices</h1>
      <p>Tui listens on this device. Recordings are scored in memory and thrown away. Nothing below is needed to practice.</p>
      <div className="stack">
        <Toggle on={keepClips} set={setKeepClips} title="Keep recordings">Saved on this device for 30 days, so you can hear the change and your therapist can check Tui's scoring.</Toggle>
        <AiChoices value={ai} set={(v) => setAi({ ...ai, ...v })} />
        <p className="muted">If a child says something in Talk Time that suggests they are not safe, Tui stops the scene, tells them to talk to a grown-up they trust and how to reach 911 and 988, and saves a note on the Therapist page. Nobody is alerted. What they said is not sent to the AI when Tui spots it first.</p>
        {!homework && <p className="muted">Next is a speech check with your child, about eight minutes with a break. Sit with them somewhere quiet.</p>}
        <p><button type="button" className="link" onClick={() => setReading(true)}>What Tui keeps, and for how long</button></p>
        <label className="check"><input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} /><span>I am this child's parent or legal guardian and I agree to these choices.</span></label>
        {full && <p className="error" role="alert">There isn't enough room on this device for another child.</p>}
        <div className="row">
          <button className="btn" disabled={!guardian} onClick={start}>Start</button>
          <button className="btn quiet" onClick={() => turn(step - 1)}>Back</button>
        </div>
      </div>
    </main>
  );
}
