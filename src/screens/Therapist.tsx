import { useMemo, useState } from "react";
import type { TextReply } from "../logic/api";
import { agreement, byDay } from "../logic/chain";
import { getNote, getPack } from "../logic/client";
import { playClip } from "../logic/clips";
import { agreement as checkAgreement, PATTERNS, SENTENCES, type CheckResult } from "../logic/check";
import { CONTENT } from "../logic/content";
import { SAMPLE_CASES, type CaseRow } from "../logic/sample";
import { isSample, newId, update, updateTrial, useApp } from "../logic/store";
import { weeklyStats } from "../logic/summaries";
import { triage } from "../logic/triage";
import { LEVEL_NAMES, LEVELS, SOUND_LABEL, SOUNDS, type AppState, type Level, type Sound } from "../logic/types";
import { Back, WrittenBy } from "../ui/bits";
import { PlanView } from "../ui/PlanView";
import { Trend } from "../ui/Trend";

function thisChild(app: AppState, now: number): CaseRow {
  const last = app.trials.at(-1)?.t;
  return {
    id: "this", name: app.child!.nickname, age: app.child!.age, sample: false,
    daysSince: last ? Math.floor((now - last) / 86_400_000) : null, stats: weeklyStats(app, now),
  };
}

export function Therapist() {
  const app = useApp();
  const [open, setOpen] = useState(false);
  if (open) return <Case back={() => setOpen(false)} />;
  const concern = app.talks.some((t) => t.concern);
  const rows = [thisChild(app, Date.now()), ...SAMPLE_CASES]
    .map((c) => ({ c, t: triage(c, !c.sample && concern) }))
    .sort((a, b) => a.t.rank - b.t.rank);
  return (
    <main className="adult wide">
      <Back />
      <h1>Caseload</h1>
      <p className="muted">Children who need a decision come first. Rows marked Sample are invented, to show the order at work.</p>
      <div className="scroll">
        <table className="cases">
          <thead><tr><th>Child</th><th>Next step</th><th>Working on</th><th>This week</th><th>On target</th></tr></thead>
          <tbody>
            {rows.map(({ c, t }) => (
              <tr key={c.id}>
                <td>{c.sample ? <strong>{c.name}</strong> : <button className="link strong" onClick={() => setOpen(true)}>{c.name}</button>}<small>{c.age} years{(c.sample || isSample(app)) && ", Sample"}</small></td>
                <td><span className={`status s${t.rank}`}>{t.label}</span><small>{t.why}</small></td>
                <td>{c.stats.sounds.map((s) => `${s.sound.toUpperCase()}, ${s.level.toLowerCase()}`).join("; ") || "Talk Time"}</td>
                <td>{c.stats.days} {c.stats.days === 1 ? "day" : "days"}, {c.stats.minutes} min</td>
                <td>{c.stats.sounds.map((s) => (s.percent === null ? "Too few tries" : `${s.percent}%`)).join("; ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}

function Case({ back }: { back: () => void }) {
  const app = useApp();
  const child = app.child!;
  const [sound, setSound] = useState<Sound>(child.sounds[0] ?? "r");
  const mine = useMemo(() => app.trials.filter((t) => t.sound === sound), [app.trials, sound]);
  const agree = agreement(app.trials);
  const concerns = app.talks.filter((t) => t.concern);
  return (
    <main className="adult wide">
      <button className="back" onClick={back}><span aria-hidden="true">←</span> Caseload</button>
      <h1>{child.nickname}, {child.age}</h1>
      {concerns.map((t) => (
        <section key={t.id} className="notice">
          <h2>Something said in Talk Time needs a person</h2>
          <p>“{t.concern}”</p>
          <p className="muted">Picked up automatically on {new Date(t.t).toLocaleString()} and may be misheard. Follow your reporting duties. It is left off the Family page, but in this prototype any grown-up using this device can open this one.</p>
          <button className="btn quiet" onClick={() => update((s) => ({ talks: s.talks.map((x) => (x.id === t.id ? { ...x, concern: undefined } : x)) }))}>I have followed up</button>
        </section>
      ))}

      {app.checks.length > 0 && <SpeechCheck result={app.checks.at(-1)!} earlier={app.checks.at(-2)} />}
      <div className="tabs" role="tablist">
        {(child.sounds.length ? child.sounds : SOUNDS).map((s) => <button key={s} role="tab" aria-selected={s === sound} onClick={() => setSound(s)}>{SOUND_LABEL[s]}</button>)}
      </div>
      <div className="columns">
        <section>
          <Trend points={byDay(mine)} title={`${SOUND_LABEL[sound]} on target, by practice day`} />
          <label className="field">Level
            <select value={app.levels[sound]} onChange={(e) => update((s) => ({ levels: { ...s.levels, [sound]: Number(e.target.value) as Level } }))}>
              {LEVELS.map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}
            </select>
            <small className="muted">Your choice applies from the next try. After that it moves with practice.</small>
          </label>
        </section>
        <Review trials={mine} agree={agree} />
      </div>
      <div className="columns">
        <Pack sound={sound} />
        <Message />
      </div>
      <Note />
    </main>
  );
}

const patternOf = (sentence: string, word: string, heard: string) =>
  SENTENCES.find((s) => s.id === sentence)?.targets.find((t) => t.word === word)?.variants.find((v) => v.heard === heard)?.pattern;

function SpeechCheck({ result, earlier }: { result: CheckResult; earlier?: CheckResult }) {
  const [missing, setMissing] = useState(false);
  const keeps = useApp().permissions?.keepClips;
  const changed = (r: CheckResult) => r.words.filter((w) => patternOf(w.sentence, w.word, w.heard) || w.heard === "other").length;
  const heard = (r: CheckResult) => r.words.filter((w) => w.heard !== "unsure").length;
  const { flagged, same } = checkAgreement(result.words);
  return (
    <section>
      <h2>Speech check, {new Date(result.t).toLocaleDateString()}</h2>
      <p>
        {changed(result)} of {heard(result)} words changed{earlier && `, compared with ${changed(earlier)} of ${heard(earlier)} on ${new Date(earlier.t).toLocaleDateString()}`}. The parent decided every word Humkite flagged or was unsure about, and could change the rest.
        {flagged > 0 && ` Humkite flagged ${flagged}. Picking before they saw its guess, the parent heard the same change in ${same}.`}
      </p>
      <details>
        <summary>Every word</summary>
        <div className="scroll"><table>
          <thead><tr><th>Word</th><th>Parent heard</th><th>Humkite's guess</th><th>Pattern</th>{keeps && <th>Recording</th>}</tr></thead>
          <tbody>{result.words.map((w) => {
            const p = patternOf(w.sentence, w.word, w.heard);
            const label = (x: string | null) => (x === null ? "None" : x === "clear" ? "Clear" : x === "unsure" ? "Can't tell" : x === "other" ? "Something else" : x.toLowerCase());
            return <tr key={w.sentence + w.word}><td>{w.word.toLowerCase()}</td><td>{label(w.heard)}</td><td>{label(w.suggested)}</td><td>{p ? PATTERNS[p].name : ""}</td>{keeps && <td><button className="link" onClick={() => void playClip(`check-${result.id}-${w.sentence}`).then((ok) => setMissing(!ok))}>Play</button></td>}</tr>;
          })}</tbody>
        </table></div>
        {keeps && <button className="btn quiet" onClick={() => void playClip(`check-${result.id}-free`).then((ok) => setMissing(!ok))}>Play the free talking</button>}
        {missing && <p className="error" role="alert">There is no recording for that one.</p>}
      </details>
      <details><summary>The plan the family sees</summary><PlanView result={result} /></details>
      {result.therapistOk
        ? <p>You approved this plan on {new Date(result.therapistOk).toLocaleDateString()}.</p>
        : <button className="btn" onClick={() => update((s) => ({ checks: s.checks.map((c) => (c.id === result.id ? { ...c, therapistOk: Date.now() } : c)) }))}>Approve this plan</button>}
      <p className="muted">To change it, set the level below, or choose different sounds on the Family page.</p>
    </section>
  );
}

function Review({ trials, agree }: { trials: AppState["trials"]; agree: { same: number; total: number } }) {
  const [missing, setMissing] = useState(false);
  const keeps = useApp().permissions?.keepClips;
  // Uncertain scores first: that is where a trained ear adds the most.
  const queue = trials
    .filter((t) => t.hasClip && t.engine && !t.therapist)
    .sort((a, b) => Math.abs(a.engine!.score - 0.5) - Math.abs(b.engine!.score - 0.5))
    .slice(0, 5);
  return (
    <section>
      <h2>Check Humkite's ear</h2>
      <p>{agree.total >= 10 ? `You agreed with ${agree.same} of ${agree.total} scores you checked (${Math.round((100 * agree.same) / agree.total)}%).` : `${agree.total} of 10 checks done before an agreement rate is shown.`}</p>
      {queue.length === 0 && <p className="muted">{keeps ? "No recordings waiting for this sound." : "The family has not turned on keeping recordings, so there is nothing to play."}</p>}
      <ul className="review">
        {queue.map((t) => (
          <li key={t.id}>
            <span><strong>{t.text}</strong><small>Humkite: {t.engine!.verdict === "yes" ? "clear" : t.engine!.verdict === "close" ? "not sure" : "not yet"}</small></span>
            <span className="row">
              <button className="chip" onClick={() => void playClip(t.id).then((ok) => setMissing(!ok))}>Play</button>
              <button className="chip" onClick={() => updateTrial(t.id, { therapist: "yes", verdict: "yes", decidedBy: "therapist" })}>Clear</button>
              <button className="chip" onClick={() => updateTrial(t.id, { therapist: "not-yet", verdict: "not-yet", decidedBy: "therapist" })}>Not yet</button>
            </span>
          </li>
        ))}
      </ul>
      {missing && <p className="error" role="alert">That recording has passed its 30 days and was deleted.</p>}
    </section>
  );
}

function Pack({ sound }: { sound: Sound }) {
  const app = useApp();
  const child = app.child!;
  const [level, setLevel] = useState<2 | 3 | 4>(2);
  const [theme, setTheme] = useState(child.interests);
  const [draft, setDraft] = useState<{ items: string[]; rejected: number } | null>(null);
  const [state, setState] = useState<"idle" | "writing">("idle");
  const [error, setError] = useState("");
  const saved = app.packs.filter((p) => p.sound === sound);
  const write = async () => {
    setError("");
    setState("writing");
    try {
      setDraft(await getPack({ sound, level, interests: theme, age: child.age }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That did not work.");
    }
    setState("idle");
  };
  return (
    <section>
      <h2>Words about what they love</h2>
      <p className="muted">{CONTENT[sound][level].length} built-in {LEVEL_NAMES[level].toLowerCase()}s for {SOUND_LABEL[sound]}{saved.length > 0 && `, plus ${saved.reduce((n, p) => n + p.items.length, 0)} you added`}.</p>
      <div className="row">
        <label className="field grow">Theme<input maxLength={80} value={theme} onChange={(e) => setTheme(e.target.value)} /></label>
        <label className="field">Level
          <select value={level} onChange={(e) => setLevel(Number(e.target.value) as 2 | 3 | 4)}>{([2, 3, 4] as const).map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}</select>
        </label>
      </div>
      <button className="btn" disabled={state === "writing"} onClick={write}>{state === "writing" ? "Writing…" : "Write with AI"}</button>
      {error && <p className="error" role="alert">{error}</p>}
      {draft && (
        <div className="stack">
          <p>Remove any you don't want. {draft.rejected > 0 && `${draft.rejected} were dropped because the engine could misjudge them.`}</p>
          <div className="chips">{draft.items.map((i) => <button key={i} className="chip" aria-label={`Remove ${i}`} onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x !== i) })}>{i} ✕</button>)}</div>
          <button className="btn" disabled={!draft.items.length} onClick={() => (update((s) => ({ packs: [...s.packs, { sound, level, items: draft.items.map((text) => ({ text })) }] })), setDraft(null))}>Approve {draft.items.length} for practice</button>
        </div>
      )}
    </section>
  );
}

function Message() {
  const app = useApp();
  const [text, setText] = useState(app.therapistMessage);
  return (
    <section>
      <h2>Message on the child's home page</h2>
      <label className="field"><span className="sr">Message</span><textarea rows={3} maxLength={160} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <button className="btn quiet" disabled={text === app.therapistMessage} onClick={() => update(() => ({ therapistMessage: text.trim() }))}>{text === app.therapistMessage ? "Saved" : "Save message"}</button>
    </section>
  );
}

function Note() {
  const app = useApp();
  const [draft, setDraft] = useState<TextReply | null>(null);
  const [writing, setWriting] = useState(false);
  const approved = app.notes.filter((n) => n.approved);
  return (
    <section>
      <h2>Home practice note</h2>
      <p className="muted">A draft from this week's numbers for you to edit. Nothing is saved until you approve it.</p>
      {draft ? (
        <div className="stack">
          <WrittenBy source={draft.source} />
          <label className="field"><span className="sr">Note</span><textarea rows={12} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} /></label>
          {draft.text.includes("[Clinician") && <p className="error">Fill in or remove the bracketed parts before approving.</p>}
          <div className="row">
            <button className="btn" disabled={draft.text.includes("[Clinician")} onClick={() => (update((s) => ({ notes: [...s.notes, { id: newId(), t: Date.now(), text: draft.text, approved: true }] })), setDraft(null))}>Approve and save</button>
            <button className="btn quiet" onClick={() => setDraft(null)}>Discard</button>
          </div>
        </div>
      ) : (
        <button className="btn" disabled={writing} onClick={async () => { setWriting(true); setDraft(await getNote(weeklyStats(app, Date.now()))); setWriting(false); }}>{writing ? "Writing…" : "Draft a note"}</button>
      )}
      {approved.map((n) => <details key={n.id}><summary>Approved {new Date(n.t).toLocaleDateString()}</summary><pre>{n.text}</pre></details>)}
    </section>
  );
}
