import { useState } from "react";
import { EXPECTED_BY, NO_FLAGS, readiness, referralReasons, type Flags } from "../logic/norms";
import { sampleState } from "../logic/sample";
import { update } from "../logic/store";
import { SOUND_LABEL, SOUNDS, type Child, type Sound } from "../logic/types";
import { AiChoices, go, Toggle, type AiUse } from "../ui/bits";
import { Humkite } from "../ui/Humkite";
import { Privacy } from "./Privacy";

const EXAMPLES: Record<Sound, string> = { r: "“wabbit” for rabbit", s: "“thun” or “shun” for sun", l: "“wion” for lion", th: "“fumb” for thumb" };

export function Setup() {
  const [step, setStep] = useState(0);
  const [child, setChild] = useState<Child>({ nickname: "", age: 7, sounds: [], stutters: false, interests: "", hasTherapist: false });
  const [flags, setFlags] = useState<Flags>(NO_FLAGS);
  const [keepClips, setKeepClips] = useState(false);
  const [ai, setAi] = useState<AiUse>({ aiTalk: false, aiWriting: false });
  const [guardian, setGuardian] = useState(false);
  const [reading, setReading] = useState(false);
  const set = (c: Partial<Child>) => setChild((old) => ({ ...old, ...c }));
  const flag = (f: Partial<Flags>) => setFlags((old) => ({ ...old, ...f }));

  if (reading) return <Privacy back={() => setReading(false)} />;
  if (step === 0)
    return (
      <main className="welcome">
        <div className="welcome-art"><Humkite mood="talking" size={300} /></div>
        <div className="stack">
          <h1>Speech practice kids can see.</h1>
          <p className="lede">Humkite shows a child what their R and S are doing while they talk, and shows their therapist what happened between visits.</p>
          <div className="row">
            <button className="btn big" onClick={() => setStep(1)}>Set up for my child</button>
            <button className="btn quiet" onClick={() => (update(() => sampleState(Date.now())), go("home"))}>Look around with sample data</button>
          </div>
          <p className="muted">For practice between therapy visits. Humkite does not diagnose or replace a speech-language pathologist.</p>
          <p><button type="button" className="link" onClick={() => setReading(true)}>What Humkite keeps, and for how long</button></p>
        </div>
      </main>
    );

  if (step === 1)
    return (
      <main className="adult narrow">
        <h1>About your child</h1>
        <form className="stack" onSubmit={(e) => (e.preventDefault(), setStep(2))}>
          <label className="field">Nickname<input required maxLength={24} value={child.nickname} onChange={(e) => set({ nickname: e.target.value })} autoComplete="off" /><small className="muted">Stays on this device. A full name is not needed.</small></label>
          <label className="field">Age
            <select value={child.age} onChange={(e) => set({ age: Number(e.target.value) })}>
              {Array.from({ length: 15 }, (_, i) => i + 4).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <fieldset>
            <legend>Which sounds worry you? (optional)</legend>
            <p className="muted">Humkite will listen to all the common ones in a short speech check.</p>
            {SOUNDS.map((s) => (
              <label key={s} className="check">
                <input type="checkbox" checked={child.sounds.includes(s)} onChange={(e) => set({ sounds: e.target.checked ? [...child.sounds, s] : child.sounds.filter((x) => x !== s) })} />
                <span><strong>{SOUND_LABEL[s]}</strong> <span className="muted">{EXAMPLES[s]}</span></span>
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Is any of this true?</legend>
            <label className="check"><input type="checkbox" checked={child.stutters} onChange={(e) => set({ stutters: e.target.checked })} /><span>They stutter: repeat, stretch or get stuck on words</span></label>
            <label className="check"><input type="checkbox" checked={child.hasTherapist} onChange={(e) => set({ hasTherapist: e.target.checked })} /><span>They already see a speech therapist</span></label>
            <label className="check"><input type="checkbox" checked={flags.hardToUnderstand} onChange={(e) => flag({ hardToUnderstand: e.target.checked })} /><span>People outside the family often can't understand them</span></label>
            <label className="check"><input type="checkbox" checked={flags.hearing} onChange={(e) => flag({ hearing: e.target.checked })} /><span>I wonder about their hearing</span></label>
            <label className="check"><input type="checkbox" checked={flags.lostSkills} onChange={(e) => flag({ lostSkills: e.target.checked })} /><span>They have lost words or skills they used to have</span></label>
            <label className="check"><input type="checkbox" checked={flags.painOrStructure} onChange={(e) => flag({ painOrStructure: e.target.checked })} /><span>Pain, trouble swallowing, or a cleft palate</span></label>
          </fieldset>
          <label className="field">What do they love? (optional)<input maxLength={80} placeholder="robots, frogs, soccer" value={child.interests} onChange={(e) => set({ interests: e.target.value })} /></label>
          <div className="row"><button className="btn">Continue</button><button type="button" className="btn quiet" onClick={() => setStep(0)}>Back</button></div>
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
            <h2>Please see a speech-language pathologist first</h2>
            <ul>{reasons.map((r) => <li key={r}>{r}</li>)}</ul>
            <p>In the US, you can ask your public school district in writing for a free evaluation, even if your child doesn't go to school there. ASHA's ProFind lists private clinicians.</p>
          </section>
        )}
        {now.length > 0 && <section><h2>Ready to practice: {now.map((s) => SOUND_LABEL[s]).join(", ")}</h2><p>Most children say {now.length > 1 ? "these" : "this"} clearly by {child.nickname}'s age, so practice makes sense.</p></section>}
        {waiting.length > 0 && (
          <section>
            <h2>Still growing: {waiting.map((s) => SOUND_LABEL[s]).join(", ")}</h2>
            <p>
              {waiting.map((s) => `Most children have a clear ${SOUND_LABEL[s]} by the time they turn ${EXPECTED_BY[s]}.`).join(" ")}{" "}
              {child.hasTherapist ? "Your therapist can still choose to work on it." : "At this age it usually comes on its own, so Humkite will not drill it yet."}
            </p>
          </section>
        )}
        {child.sounds.length === 0 && !child.stutters && <p>Nothing here needs a clinician first. The speech check comes next.</p>}
        <div className="row"><button className="btn" onClick={() => setStep(3)}>Continue</button><button className="btn quiet" onClick={() => setStep(1)}>Back</button></div>
      </main>
    );
  }

  return (
    <main className="adult narrow">
      <h1>Your choices</h1>
      <p>Humkite listens on this device. Recordings are scored in memory and thrown away. Nothing below is needed to practice.</p>
      <div className="stack">
        <Toggle on={keepClips} set={setKeepClips} title="Keep recordings for our therapist">Saved on this device for 30 days so your therapist can check Humkite's scoring.</Toggle>
        <AiChoices value={ai} set={(v) => setAi({ ...ai, ...v })} />
        <p className="muted">If a child says something in Talk Time that suggests they are not safe, Humkite stops the scene, tells them to talk to a grown-up they trust and how to reach 911 and 988, and saves a note on the Therapist page. Nobody is alerted. What they said is not sent to the AI when Humkite spots it first.</p>
        <p className="muted">Next is a five-minute speech check with your child. Sit with them somewhere quiet.</p>
        <p><button type="button" className="link" onClick={() => setReading(true)}>What Humkite keeps, and for how long</button></p>
        <label className="check"><input type="checkbox" checked={guardian} onChange={(e) => setGuardian(e.target.checked)} /><span>I am this child's parent or legal guardian and I agree to these choices.</span></label>
        <div className="row">
          <button className="btn" disabled={!guardian} onClick={() => (update(() => ({ child, permissions: { consentAt: Date.now(), keepClips, ...ai } })), go("home"))}>Start</button>
          <button className="btn quiet" onClick={() => setStep(2)}>Back</button>
        </div>
      </div>
    </main>
  );
}
