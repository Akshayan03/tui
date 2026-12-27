import { useEffect, useMemo, useState } from "react";
import type { Stats, TextReply } from "../logic/api";
import { addCase, fileReport, removeCase, rowFor, suggestNext, updateCase, useCases, type Case as ChildCase } from "../logic/caseload";
import { agreement, byDay } from "../logic/chain";
import { getNote, getPack, useAiReady } from "../logic/client";
import { loadClip, playClip } from "../logic/clips";
import { agreement as checkAgreement, PATTERNS, patternOf, type CheckResult } from "../logic/check";
import { CONTENT } from "../logic/content";
import type { CaseRow } from "../logic/sample";
import { applyHomework, findReport, guessScore, homeworkLink, makeReport, newCode, pointsFrom, statsFrom } from "../logic/share";
import { isSample, newId, switchTo, update, updateTrial, useApp, useKids } from "../logic/store";
import { makeStudy } from "../logic/study";
import { weeklyStats } from "../logic/summaries";
import { triage } from "../logic/triage";
import { LEVEL_NAMES, LEVELS, SOUND_LABEL, SOUNDS, isScored, type AppState, type Level, type NoteRecord, type Sound } from "../logic/types";
import { Back, day, go, WrittenBy } from "../ui/bits";
import { KeepHint, OpenBackup, SaveBackup } from "../ui/Backup";
import { HomeworkView, PrintSheet } from "../ui/HomeworkView";
import { Icon } from "../ui/Icon";
import { PlanView } from "../ui/PlanView";
import { ShareBox } from "../ui/ShareBox";
import { Trend } from "../ui/Trend";
import { HomeworkEditor } from "./HomeworkEditor";

/** Children on this device are told apart from a therapist's own list by this. */
const HERE = "this-";
function thisChild(app: AppState, now: number): CaseRow {
  const last = app.trials.at(-1)?.t;
  return {
    id: HERE + app.kid, name: app.child!.nickname, age: app.child!.age, sample: false,
    daysSince: last ? Math.floor((now - last) / 86_400_000) : null, stats: weeklyStats(app, now),
  };
}

export function Therapist({ open }: { open?: string }) {
  const app = useApp();
  const cases = useCases();
  const kids = useKids();
  const [adding, setAdding] = useState<"child" | "report" | null>(null);
  // Coming back from the child just added, the form has done its job.
  useEffect(() => setAdding(null), [open]);
  const here = open === "this" ? app.kid : open?.startsWith(HERE) ? open.slice(HERE.length) : null;
  useEffect(() => {
    if (here !== null) switchTo(here);
  }, [here]);
  if (here !== null && app.child && here === app.kid) return <Case back={() => go("therapist")} />;
  const one = cases.find((c) => c.id === open);
  if (one) return <RemoteCase key={one.id} c={one} />;
  const now = Date.now();
  const mine = cases.filter((c) => !c.sample);
  const rows = [...kids.map((k) => ({ c: thisChild(k, now), concern: k.talks.some((t) => t.concern) })), ...cases.map((c) => ({ c: rowFor(c, now), concern: false }))]
    .map(({ c, concern }) => ({ c, t: triage(c, concern) }))
    .sort((a, b) => a.t.rank - b.t.rank);
  return (
    <main className="adult wide">
      <Back label={app.child ? "Home" : "Start"} />
      <div className="row spread">
        <h1>Caseload</h1>
        <div className="row">
          <button className="btn quiet" aria-expanded={adding === "report"} onClick={() => setAdding(adding === "report" ? null : "report")}><Icon name="clipboard" /> Add a report</button>
          <button className="btn" aria-expanded={adding === "child"} onClick={() => setAdding(adding === "child" ? null : "child")}><Icon name="plus" /> Add a child</button>
        </div>
      </div>
      {adding === "child" && <AddChild />}
      {adding === "report" && <AddReport />}
      {rows.length === 0 ? (
        <section className="empty">
          <h2>Send your first homework</h2>
          <p>Add a child by initials, pick their sounds, and show the family a code to scan. No accounts, and nothing about the child leaves this device except in the link you hand over.</p>
        </section>
      ) : (
        <>
          <p className="muted">Whoever needs a decision comes first.</p>
          <div className="scroll">
            <table className="cases">
              <thead><tr><th>Child</th><th>Next step</th><th>Working on</th><th>This week</th><th>On target</th></tr></thead>
              <tbody>
                {rows.map(({ c, t }) => (
                  <tr key={c.id} onClick={() => go(`therapist/${c.id}`)}>
                    <td><button className="link strong" onClick={(e) => (e.stopPropagation(), go(`therapist/${c.id}`))}>{c.name}</button><small>{c.age} years{(c.sample || (c.id.startsWith(HERE) && isSample(app))) && ", invented"}</small></td>
                    <td><span className={`status s${t.rank}`}>{t.label}</span><small>{t.why}</small></td>
                    <td>{c.stats.sounds.map((s) => `${SOUND_LABEL[s.sound]}, ${s.level.toLowerCase()}`).join("; ") || (c.id.startsWith(HERE) ? "Talk Time" : "No homework yet")}</td>
                    <td>{c.stats.days} {c.stats.days === 1 ? "day" : "days"}, {c.stats.minutes} min</td>
                    <td>{c.stats.sounds.map((s) => (s.percent === null ? "Too few tries" : `${s.percent}%`)).join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <section>
        <h2>Keep it safe</h2>
        <p>This list lives only in this browser. {mine.length > 0 && "Save a backup every week or two, or to move to another device."}</p>
        <KeepHint started={mine.length > 0} />
        {mine.length > 0 && <SaveBackup kind="caseload" make={() => ({ kind: "caseload", t: now, cases: mine })} />}
        <details>
          <summary>Open a backup</summary>
          <OpenBackup />
        </details>
      </section>
      <p><button className="link" onClick={() => go("study")}><Icon name="ear" /> Scoring study: does Tui hear what you hear?</button></p>
    </main>
  );
}

function AddChild() {
  const [label, setLabel] = useState("");
  const [age, setAge] = useState(7);
  return (
    <form className="row add-row" onSubmit={(e) => {
      e.preventDefault();
      const id = newCode();
      addCase({ id, label: label.trim(), age, addedAt: Date.now(), homework: null, reports: [] });
      go(`therapist/${id}`);
    }}>
      <label className="field grow">Initials<input required autoFocus maxLength={12} value={label} onChange={(e) => setLabel(e.target.value)} autoComplete="off" /></label>
      <label className="field">Age<select value={age} onChange={(e) => setAge(Number(e.target.value))}>{Array.from({ length: 16 }, (_, i) => i + 3).map((a) => <option key={a}>{a}</option>)}</select></label>
      <button className="btn">Add</button>
    </form>
  );
}

function AddReport() {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  return (
    <form className="stack add-row" onSubmit={(e) => {
      e.preventDefault();
      const r = findReport(text);
      if (!r) return setBad(true);
      go(fileReport(r) ? `therapist/${r.id}` : `report=${text.match(/#?report=([\w-]+)/)![1]}`);
    }}>
      <label className="field">Paste the family's link<input required autoFocus value={text} onChange={(e) => (setText(e.target.value), setBad(false))} autoComplete="off" /><small className="muted">Or scan their code with this device's camera app.</small></label>
      {bad && <p className="error" role="alert">There is no complete report in that. Ask them to copy the link again.</p>}
      <button className="btn">Open</button>
    </form>
  );
}

/** A child who practices on their own family's device. Everything here came in a link the family chose to send. */
function RemoteCase({ c }: { c: ChildCase }) {
  const last = c.reports.at(-1);
  const [editing, setEditing] = useState(!c.homework);
  const [asking, setAsking] = useState(false);
  const stats = last && statsFrom(last, c.age, LEVEL_NAMES);
  return (
    <main className="adult wide">
      <button className="back" onClick={() => go("therapist")}><Icon name="back" /> Caseload</button>
      <div className="row spread">
        <h1>{c.label}, {c.age} {c.sample && <span className="tag">Invented</span>}</h1>
        {asking ? (
          <div className="row"><button className="btn danger" onClick={() => (removeCase(c.id), go("therapist"))}>Remove {c.label}</button><button className="btn quiet" onClick={() => setAsking(false)}>Keep</button></div>
        ) : <button className="icon-btn" aria-label={`Remove ${c.label} from this device`} onClick={() => setAsking(true)}><Icon name="trash" /></button>}
      </div>
      <div className="columns">
        <section>
          <h2>Homework</h2>
          {editing || !c.homework ? (
            <HomeworkEditor id={c.id} age={c.age} last={c.homework} suggested={suggestNext(c)} label="Make the link"
              done={(homework) => (updateCase(c.id, { homework }), setEditing(false))} />
          ) : (
            <>
              <ShareBox link={homeworkLink(c.homework, location.origin)} title="Show this to the family" print>
                <p>They scan it once. No account, no download.</p>
              </ShareBox>
              <HomeworkView h={c.homework} />
              <button className="btn quiet" onClick={() => setEditing(true)}>Set new homework</button>
              <PrintSheet h={c.homework} name={c.label} />
            </>
          )}
        </section>
        <section>
          <h2>Practice at home</h2>
          {last && stats ? (
            <>
              <p>{last.days} {last.days === 1 ? "day" : "days"}, {last.minutes} minutes in the week to {day(last.t)}. {last.talks > 0 && `${last.talks} Talk Time ${last.talks === 1 ? "scene" : "scenes"}.`}</p>
              {last.sounds.map((x) => (
                <div key={x.s} className="stack">
                  <Trend points={pointsFrom(x.pts)} title={`${SOUND_LABEL[x.s]} on target, by practice day`} />
                  <p className="muted">{x.w} tries this week.{x.g[1] > 0 && ` Guess Game: a listener who didn't know the word heard it right ${x.g[0]} of ${x.g[1]} times.`} {isScored(x.s) ? "Scored by the app, with a grown-up deciding the unclear ones." : "Judged by a grown-up at home."}</p>
                </div>
              ))}
            </>
          ) : <p>Nothing yet. The family taps <strong>Share with therapist</strong> on their Family page and sends you the link.</p>}
        </section>
      </div>
      {stats && <Note stats={stats} notes={c.notes ?? []} save={(n) => updateCase(c.id, { notes: [...(c.notes ?? []), n] })} />}
    </main>
  );
}

function Case({ back }: { back: () => void }) {
  const app = useApp();
  const child = app.child!;
  const [sound, setSound] = useState<Sound>(child.sounds[0] ?? "r");
  const mine = useMemo(() => app.trials.filter((t) => t.sound === sound), [app.trials, sound]);
  const agree = agreement(app.trials);
  const guess = guessScore(app.guesses, sound, Date.now());
  const aiReady = useAiReady();
  const [assigning, setAssigning] = useState(false);
  const concerns = app.talks.filter((t) => t.concern);
  return (
    <main className="adult wide">
      <button className="back" onClick={back}><Icon name="back" /> Caseload</button>
      <h1>{child.nickname}, {child.age}</h1>
      {concerns.map((t) => (
        <section key={t.id} className="notice">
          <h2>Something said in Talk Time needs a person</h2>
          <p>“{t.concern}”</p>
          <p className="muted">Picked up automatically on {new Date(t.t).toLocaleString()} and may be misheard. Follow your reporting duties. It is left off the Family page, but in this prototype any grown-up using this device can open this one.</p>
          <button className="btn quiet" onClick={() => update((s) => ({ talks: s.talks.map((x) => (x.id === t.id ? { ...x, concern: undefined } : x)) }))}>I have followed up</button>
        </section>
      ))}

      <section>
        <h2>Homework</h2>
        {assigning ? (
          <HomeworkEditor id={app.homework?.id} age={child.age} last={app.homework} label="Start this homework"
            suggested={suggestNext({ id: "this", label: child.nickname, age: child.age, addedAt: 0, homework: app.homework, reports: child.sounds.length ? [makeReport(app, "thischild", Date.now())] : [] })}
            done={(h) => (update((x) => applyHomework(x, h)), setAssigning(false))} />
        ) : (
          <>
            {app.homework ? <HomeworkView h={app.homework} /> : <p>None set. {child.nickname} is practicing from the plan.</p>}
            <button className="btn" onClick={() => setAssigning(true)}>Set new homework</button>
          </>
        )}
      </section>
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
            <small className="muted">Your choice applies from the next try. After that it moves with practice, unless the homework holds it.</small>
          </label>
          {guess[1] > 0 && <p className="muted">Guess Game: a listener who didn't know the word heard it right {guess[0]} of {guess[1]} times in four weeks.</p>}
        </section>
        <Review trials={mine} agree={agree} />
      </div>
      <div className="columns">
        {aiReady && <Pack sound={sound} />}
        <Message />
      </div>
      <Note stats={weeklyStats(app, Date.now())} notes={app.notes} save={(n) => update((x) => ({ notes: [...x.notes, n] }))} />
    </main>
  );
}

function SpeechCheck({ result, earlier }: { result: CheckResult; earlier?: CheckResult }) {
  const [missing, setMissing] = useState(false);
  const keeps = useApp().permissions?.keepClips;
  const changed = (r: CheckResult) => r.words.filter((w) => patternOf(w) || w.heard === "other").length;
  const heard = (r: CheckResult) => r.words.filter((w) => w.heard !== "unsure").length;
  const { flagged, same } = checkAgreement(result.words);
  return (
    <section>
      <h2>Speech check, {day(result.t)}</h2>
      <p>
        {changed(result)} of {heard(result)} words changed{earlier && `, compared with ${changed(earlier)} of ${heard(earlier)} on ${day(earlier.t)}`}. The parent decided every word Tui flagged or was unsure about, and could change the rest.
        {flagged > 0 && ` Tui flagged ${flagged}. Picking before they saw its guess, the parent heard the same change in ${same}.`}
      </p>
      <details>
        <summary>Every word</summary>
        <div className="scroll"><table>
          <thead><tr><th>Word</th><th>Parent heard</th><th>Tui's guess</th><th>Pattern</th>{keeps && <th>Recording</th>}</tr></thead>
          <tbody>{result.words.map((w) => {
            const p = patternOf(w);
            const label = (x: string | null) => (x === null ? "None" : x === "clear" ? "Clear" : x === "unsure" ? "Can't tell" : x === "other" ? "Something else" : x.toLowerCase());
            return <tr key={w.sentence + w.word}><td>{w.word.toLowerCase()}</td><td>{label(w.heard)}</td><td>{label(w.suggested)}</td><td>{p ? PATTERNS[p].name : ""}</td>{keeps && <td><button className="link" onClick={() => void playClip(`check-${result.id}-${w.sentence}`).then((ok) => setMissing(!ok))}>Play</button></td>}</tr>;
          })}</tbody>
        </table></div>
        {keeps && <button className="btn quiet" onClick={() => void playClip(`check-${result.id}-free`).then((ok) => setMissing(!ok))}>Play the free talking</button>}
        {missing && <p className="error" role="alert">There is no recording for that one.</p>}
      </details>
      <details><summary>The plan the family sees</summary><PlanView result={result} /></details>
      {result.therapistOk
        ? <p>You approved this plan on {day(result.therapistOk)}.</p>
        : <button className="btn" onClick={() => update((s) => ({ checks: s.checks.map((c) => (c.id === result.id ? { ...c, therapistOk: Date.now() } : c)) }))}>Approve this plan</button>}
      <p className="muted">To change it, set the level below, or choose different sounds on the Family page.</p>
    </section>
  );
}

function Review({ trials, agree }: { trials: AppState["trials"]; agree: { same: number; total: number } }) {
  const [missing, setMissing] = useState(false);
  const keeps = useApp().permissions?.keepClips;
  /** What Tui said, shown only after the therapist has decided. Seeing it first would pull their answer toward it. */
  const [told, setTold] = useState<AppState["trials"][number] | null>(null);
  // In the order of their random ids. Picking the hardest first would make the agreement rate look worse than it is.
  const queue = trials
    .filter((t) => t.hasClip && t.engine && !t.therapist)
    .sort((a, b) => (a.id < b.id ? -1 : 1))
    .slice(0, 5);
  const decide = (t: AppState["trials"][number], heard: "yes" | "not-yet") => {
    updateTrial(t.id, { therapist: heard, verdict: heard, decidedBy: "therapist" });
    setTold({ ...t, therapist: heard });
  };
  return (
    <section>
      <h2>Check Tui's ear</h2>
      <p>{agree.total >= 10 ? `You agreed with ${agree.same} of ${agree.total} scores you checked (${Math.round((100 * agree.same) / agree.total)}%).` : `${agree.total} of 10 checks done before an agreement rate is shown.`}</p>
      {queue.length === 0 && <p className="muted">{keeps ? "No recordings waiting for this sound." : "The family has not turned on keeping recordings, so there is nothing to play."}</p>}
      <ul className="review">
        {queue.map((t) => (
          <li key={t.id}>
            <strong>{t.text}</strong>
            <span className="row">
              <button className="chip" onClick={() => void playClip(t.id).then((ok) => setMissing(!ok))}>Play</button>
              <button className="chip" onClick={() => decide(t, "yes")}>Clear</button>
              <button className="chip" onClick={() => decide(t, "not-yet")}>Not yet</button>
            </span>
          </li>
        ))}
      </ul>
      <p className="muted" role="status">{told ? `${told.text}: you said ${said(told.therapist!)}, Tui said ${said(told.engine!.verdict)}.` : queue.length > 0 ? "You'll see what Tui said after you decide." : ""}</p>
      {missing && <p className="error" role="alert">That recording has passed its 30 days and was deleted.</p>}
      {keeps && trials.some((t) => t.hasClip && t.engine) && <ForStudy />}
    </section>
  );
}

const said = (v: "yes" | "close" | "not-yet") => (v === "yes" ? "clear" : v === "close" ? "not sure" : "not yet");

/** Recordings leave this device only here, and only by someone's hand. */
function ForStudy() {
  const app = useApp();
  const [agreed, setAgreed] = useState(false);
  return (
    <details>
      <summary>Save the recordings for a scoring study</summary>
      <div className="stack">
        <p>One locked file with every R and S recording on this device, the child's age and a random code. No name.</p>
        <label className="check"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} /><span>This family has agreed in writing to share recordings for the study.</span></label>
        {agreed && <SaveBackup kind="study" label="Save recordings" make={() => {
          const code = app.homework?.id ?? (app.shareId || newCode());
          if (!app.homework && !app.shareId) update(() => ({ shareId: code }));
          return makeStudy(app, code, Date.now(), loadClip);
        }} />}
      </div>
    </details>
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

function Note({ stats, notes, save }: { stats: Stats; notes: NoteRecord[]; save: (n: NoteRecord) => void }) {
  const [draft, setDraft] = useState<TextReply | null>(null);
  const [writing, setWriting] = useState(false);
  const approved = notes.filter((n) => n.approved);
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
            <button className="btn" disabled={draft.text.includes("[Clinician")} onClick={() => (save({ id: newId(), t: Date.now(), text: draft.text, approved: true }), setDraft(null))}>Approve and save</button>
            <button className="btn quiet" onClick={() => setDraft(null)}>Discard</button>
          </div>
        </div>
      ) : (
        <button className="btn" disabled={writing} onClick={async () => { setWriting(true); setDraft(await getNote(stats)); setWriting(false); }}>{writing ? "Writing…" : "Draft a note"}</button>
      )}
      {approved.map((n) => <details key={n.id}><summary>Approved {day(n.t)}</summary><pre>{n.text}</pre></details>)}
    </section>
  );
}
