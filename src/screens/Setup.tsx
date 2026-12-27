import { useState } from "react";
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
  const [step, setStep] = useState(homework || another ? 1 : 0);
  const [child, setChild] = useState<Child>(() => ({ nickname: "", face: freeFace(kids), age: 7, sounds: homework?.sounds.map((x) => x.s) ?? [], needs: [], interests: "", hasTherapist: homework !== null }));
  const [flags, setFlags] = useState<Flags>(NO_FLAGS);
  const [keepClips, setKeepClips] = useState(false);
  const [ai, setAi] = useState<AiUse>({ aiTalk: false, aiWriting: false });
  const [guardian, setGuardian] = useState(false);
  const [reading, setReading] = useState(false);
  const [full, setFull] = useState(false);
  const start = () => {
    if (!beginChild({ child, ladder: ladderFor(child.needs), permissions: { consentAt: Date.now(), keepClips, ...ai } })) return setFull(true);
    if (homework) {
      update((s) => applyHomework(s, homework));
      clearWaiting();
    }
    answered();
    go("home");
  };
  const leave = () => {
    if (!another) return setStep(0);
    clearWaiting();
    go("home");
  };
  const set = (c: Partial<Child>) => setChild((old) => ({ ...old, ...c }));
  const flag = (f: Partial<Flags>) => setFlags((old) => ({ ...old, ...f }));

  if (reading) return <Privacy back={() => setReading(false)} />;
  if (step === 0)
    return (
      <main className="welcome">
        <div className="welcome-art"><Tui mood="talking" size={300} /></div>
        <div className="stack">
          <h1>Speech practice kids can see.</h1>
          <p className="lede">Your therapist picks the homework. Tui (say “too-ee”) makes it a game, and shows them how it went.</p>
          <div className="row">
            <button className="btn big" onClick={() => setStep(1)}>Set up for my child</button>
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

  if (step === 1)
    return (
      <main className="adult narrow">
        <h1>About your child</h1>
        <form className="stack" onSubmit={(e) => (e.preventDefault(), setStep(2))}>
          <label className="field">Nickname<input required maxLength={24} value={child.nickname} onChange={(e) => set({ nickname: e.target.value })} autoComplete="off" /><small className="muted">Stays on this device. A full name is not needed.</small></label>
          {another && (
            <fieldset>
              <legend>Their animal</legend>
              <div className="row faces-small">{FACES.map((f) => <button key={f} type="button" className="face-chip" aria-pressed={child.face === f} aria-label={`Animal ${f}`} onClick={() => set({ face: f })}>{f}</button>)}</div>
            </fieldset>
          )}
          <label className="field">Age
            <select value={child.age} onChange={(e) => set({ age: Number(e.target.value) })}>
              {Array.from({ length: 15 }, (_, i) => i + 4).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Which sounds worry you? (optional)</legend>
            <p className="muted">Tui will listen to all the common ones in a short speech check.</p>
            <SoundPicker value={child.sounds} set={(sounds) => set({ sounds })} />
          </fieldset>
          <fieldset>
            <legend>What else do you notice? (optional)</legend>
            <NeedPicker value={child.needs} set={(needs) => set({ needs })} />
          </fieldset>
          <fieldset>
            <legend>Is any of this true?</legend>
            <label className="check"><input type="checkbox" checked={child.hasTherapist} onChange={(e) => set({ hasTherapist: e.target.checked })} /><span>They already see a speech therapist</span></label>
            <label className="check"><input type="checkbox" checked={flags.hardToUnderstand} onChange={(e) => flag({ hardToUnderstand: e.target.checked })} /><span>People outside the family often can't understand them</span></label>
            <label className="check"><input type="checkbox" checked={flags.hearing} onChange={(e) => flag({ hearing: e.target.checked })} /><span>I wonder about their hearing</span></label>
            <label className="check"><input type="checkbox" checked={flags.lostSkills} onChange={(e) => flag({ lostSkills: e.target.checked })} /><span>They have lost words or skills they used to have</span></label>
            <label className="check"><input type="checkbox" checked={flags.painOrStructure} onChange={(e) => flag({ painOrStructure: e.target.checked })} /><span>Pain, trouble swallowing, or a cleft palate</span></label>
          </fieldset>
          <label className="field">What do they love? (optional)<input maxLength={80} placeholder="robots, frogs, soccer" value={child.interests} onChange={(e) => set({ interests: e.target.value })} /></label>
          <div className="row"><button className="btn">Continue</button><button type="button" className="btn quiet" onClick={leave}>{another ? "Cancel" : "Back"}</button></div>
        </form>
      </main>
    );

  if (step === 2) {
    const reasons = referralReasons(child, flags);
    const waiting = child.sounds.filter((s) => readiness(s, child.age) === "wait");
    const now = child.sounds.filter((s) => !waiting.includes(s));
    return (
      <main className="adult narrow">
        <h1>Where to start</h1>
        {reasons.length > 0 && (
          <section className="notice">
            <h2>Please see a professional first</h2>
            <ul>{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            <p>In the US, you can ask your public school district in writing for a free speech and language evaluation, even if your child doesn't go to school there. ASHA's ProFind lists private speech-language pathologists. In Canada, ask your school board or your province's children's speech program, or search Speech-Language & Audiology Canada's directory.</p>
          </section>
        )}
        {now.length > 0 && <section><h2>Ready to practice: {now.map((s) => SOUND_LABEL[s]).join(", ")}</h2><p>Most children say {now.length > 1 ? "these" : "this"} clearly by {child.nickname}'s age, so practice makes sense.</p></section>}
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
        {child.sounds.length === 0 && child.needs.length === 0 && reasons.length === 0 && <p>Nothing here needs a clinician first. The speech check comes next.</p>}
        <div className="row"><button className="btn" onClick={() => setStep(3)}>Continue</button><button className="btn quiet" onClick={() => setStep(1)}>Back</button></div>
      </main>
    );
  }

  return (
    <main className="adult narrow">
      <h1>Your choices</h1>
      <p>Tui listens on this device. Recordings are scored in memory and thrown away. Nothing below is needed to practice.</p>
      <div className="stack">
        <Toggle on={keepClips} set={setKeepClips} title="Keep recordings for our therapist">Saved on this device for 30 days so your therapist can check Tui's scoring.</Toggle>
        <AiChoices value={ai} set={(v) => setAi({ ...ai, ...v })} />
        <p className="muted">If a child says something in Talk Time that suggests they are not safe, Tui stops the scene, tells them to talk to a grown-up they trust and how to reach 911 and 988, and saves a note on the Therapist page. Nobody is alerted. What they said is not sent to the AI when Tui spots it first.</p>
        {!homework && <p className="muted">Next is a speech check with your child, about eight minutes with a break. Sit with them somewhere quiet.</p>}
        <p><button type="button" className="link" onClick={() => setReading(true)}>What Tui keeps, and for how long</button></p>
        <label className="check"><input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} /><span>I am this child's parent or legal guardian and I agree to these choices.</span></label>
        {full && <p className="error" role="alert">There isn't enough room on this device for another child.</p>}
        <div className="row">
          <button className="btn" disabled={!guardian} onClick={start}>Start</button>
          <button className="btn quiet" onClick={() => setStep(2)}>Back</button>
        </div>
      </div>
    </main>
  );
}
