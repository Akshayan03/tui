import { useEffect, useRef, useState } from "react";
import { tell } from "../audio/tell";
import type { Recording } from "../audio/recorder";
import { prepareListening, weigh } from "../audio/transcribe";
import { hush, speak } from "../audio/voice";
import { qualityProblem, score, type Verdict } from "../engine/score";
import { buildPlan, combine, HALF, SENTENCES, suggest, swap, TALK_GOALS, type CheckedWord, type CheckResult, type CheckSentence, type Suggestion, type TalkAnswers } from "../logic/check";
import { getPlanText } from "../logic/client";
import { playRecording, saveClip } from "../logic/clips";
import { needsTime } from "../logic/needs";
import { getState, newId, update, useApp, useKids } from "../logic/store";
import { Back, go, GrownUpGate } from "../ui/bits";
import { Tui } from "../ui/Tui";
import { MicButton } from "../ui/MicButton";
import { PlanView } from "../ui/PlanView";
import { useMic } from "../ui/useMic";
import { WarmUp } from "./WarmUp";

/** What was recorded for one sentence, and the software's suggestion for each word once it is ready. */
interface Take { rec: Recording | null; suggestions: Promise<Suggestion[] | null> }

async function listenBack(s: CheckSentence, rec: Recording): Promise<Suggestion[] | null> {
  const voice = getState().voice;
  let engine: Verdict | null = null;
  if (s.engine && voice) {
    const r = score(s.engine, rec.samples, rec.rate, voice);
    if (r.ok) engine = r.verdict;
  }
  try {
    const all = s.targets.flatMap((t) => t.variants.map((v) => swap(s.text, t.word, v.heard)));
    const weights = await weigh(rec, s.text, all);
    if (weights.length !== all.length) return null;
    let at = 0;
    return s.targets.map((t) => combine(suggest(t, weights.slice(at, (at += t.variants.length))), engine));
  } catch {
    return null; // The grown-up can still judge every word by ear.
  }
}

type Step = "hello" | "voice" | "sentences" | "free" | "handover" | "review" | "talk" | "plan";

export function Check() {
  const app = useApp();
  const child = app.child!;
  const kids = useKids();
  const skip = () => (update(() => ({ skippedCheck: true })), go("home"));
  const [step, setStep] = useState<Step>("hello");
  const takes = useRef(new Map<string, Take>());
  const [words, setWords] = useState<CheckedWord[]>([]);
  const [result, setResult] = useState<CheckResult | null>(null);

  useEffect(() => {
    if (step === "hello") tell("Let's play copycat! Tui says something. You say it back, your own way.");
    if (step === "handover") tell("You did it! Now find your grown-up.", "flower");
    return hush;
  }, [step]);

  if (step === "hello")
    return (
      <main className="kid center">
        {app.checks.length > 0 || app.skippedCheck ? <Back /> : kids.length > 1 && <Back to="who" label="Who's playing?" />}
        <Tui mood="happy" size={200} />
        <h1>Let's play copycat!</h1>
        <p className="kid-lead">Tui says something. You say it back, your own way. There are no wrong answers.</p>
        <button className="btn big" onClick={() => { void prepareListening().catch(() => {}); setStep(app.voice ? "sentences" : "voice"); }}>I'm ready</button>
        <p className="kid-note">Grown-up: sit close, stay quiet, and don't correct anything. It takes about eight minutes, with a break in the middle where you can stop.</p>
        {app.checks.length === 0 && !app.skippedCheck && <button className="link" onClick={skip}>{child.hasTherapist ? "Our therapist already chose the sounds" : child.needs.includes("quiet") ? "They'd rather not talk yet. Skip this for now" : "Do this later"}</button>}
      </main>
    );
  if (step === "voice") return <WarmUp onDone={() => setStep("sentences")} />;
  if (step === "sentences") return <Sentences takes={takes.current} done={() => setStep("free")} />;
  if (step === "free") return <FreeTalk takes={takes.current} done={() => setStep("handover")} />;
  if (step === "handover")
    return (
      <main className="kid center">
        <Tui mood="happy" size={220} />
        <h1>You did it! Now find your grown-up.</h1>
        <button className="btn big" onClick={() => setStep("review")}>I'm the grown-up</button>
      </main>
    );
  return (
    <GrownUpGate>
      {step === "review" ? (
        <Review takes={takes.current} done={(w) => (setWords(w), setStep("talk"), window.scrollTo(0, 0))} />
      ) : step === "talk" ? (
        <TalkQuestions name={child.nickname} rec={takes.current.get("free")?.rec ?? null} done={async (talk) => {
          const now = Date.now();
          const plan = buildPlan(child, words, talk, now);
          const base = { id: newId(), t: now, words, talk, plan };
          const text = await getPlanText(child, base);
          if (app.permissions?.keepClips)
            for (const [id, take] of takes.current) if (take.rec) void saveClip(`check-${base.id}-${id}`, take.rec).catch(() => {});
          setResult({ ...base, text });
          setStep("plan");
          window.scrollTo(0, 0);
        }} />
      ) : (
        <main className="adult narrow">
          <h1>{child.nickname}'s plan</h1>
          <PlanView result={result!} />
          <button className="btn" onClick={() => {
            const plan = result!.plan;
            update((s) => ({
              checks: [...s.checks, result!],
              child: { ...s.child!, sounds: plan.focus.map((f) => f.sound) },
              // A sound already being practiced keeps the level the child has earned.
              levels: { ...s.levels, ...Object.fromEntries(plan.focus.filter((f) => !s.trials.some((t) => t.sound === f.sound)).map((f) => [f.sound, f.level])) },
            }));
            go("home");
          }}>Use this plan</button>
          {child.sounds.length > 0 && app.trials.length > 0 && (
            <button className="btn quiet" onClick={() => (update((s) => ({ checks: [...s.checks, result!] })), go("home"))}>Save it, but keep practicing the same sounds</button>
          )}
        </main>
      )}
    </GrownUpGate>
  );
}

function Sentences({ takes, done }: { takes: Map<string, Take>; done: () => void }) {
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<"model" | "turn" | "listening">("model");
  const [note, setNote] = useState("");
  const [resting, setResting] = useState(false);
  const { record, stop, level, error } = useMic();
  const s = SENTENCES[at];

  const model = async () => {
    setPhase("model");
    await speak(s.text);
    setPhase("turn");
  };
  const next = () => {
    hush();
    setNote("");
    if (at + 1 === SENTENCES.length) return done();
    setAt(at + 1);
    setPhase("model");
    if (at + 1 === HALF) setResting(true);
  };
  const listen = async () => {
    if (phase === "listening") return stop();
    hush();
    setNote("");
    setPhase("listening");
    const rec = await record({ maxSeconds: 10, pause: needsTime(getState().child?.needs ?? []) ? 3 : 1.4 });
    setPhase("turn");
    if (!rec) return;
    const problem = qualityProblem(rec.samples, rec.rate);
    if (problem === "quiet" || problem === "short") return setNote("Tui missed that. One more time?");
    takes.set(s.id, { rec, suggestions: listenBack(s, rec) });
    next();
  };
  const without = () => {
    takes.set(s.id, { rec: null, suggestions: Promise.resolve(null) });
    next();
  };

  if (resting)
    return (
      <main className="kid center">
        <Tui mood="happy" size={210} />
        <h1>Halfway! Shake out your wings.</h1>
        <p className="kid-lead">Want to do the other half?</p>
        <button className="btn big" onClick={() => setResting(false)}>Keep going</button>
        <button className="btn quiet" onClick={done}>That's enough today</button>
        <p className="kid-note">Grown-up: stopping is fine. The plan will say which sounds nobody heard.</p>
      </main>
    );
  return (
    <main className="kid practice">
      <header className="practice-top">
        <span />
        <div className="bar" role="progressbar" aria-label="Sentences done" aria-valuemin={0} aria-valuemax={SENTENCES.length} aria-valuenow={at}><span style={{ width: `${(100 * at) / SENTENCES.length}%` }} /></div>
        <button className="link muted" onClick={next}>Skip</button>
      </header>
      <section className="stage">
        <div className="picture" aria-hidden="true">{s.emoji}</div>
        <p className="kid-word long">{s.text}</p>
      </section>
      <section className="actions" aria-live="polite">
        {phase === "model" && !takes.has(s.id) ? (
          <button className="btn big" onClick={model}>Hear Tui say it</button>
        ) : (
          <>
            <MicButton on={phase === "listening"} level={level} onClick={listen} label={phase === "listening" ? "Listening" : "My turn"} />
            {phase !== "listening" && <button className="btn quiet" onClick={() => void speak(s.text)}>Hear it again</button>}
          </>
        )}
        <p className="kid-note">{error ?? note}</p>
        {error && <button className="btn quiet" onClick={without}>Go on without recording</button>}
      </section>
    </main>
  );
}

/** Ordinary talking, which repeating sentences cannot show. Nothing scores it: the grown-up listens. */
function FreeTalk({ takes, done }: { takes: Map<string, Take>; done: () => void }) {
  const [on, setOn] = useState(false);
  const { record, stop, level, error } = useMic();
  const listen = async () => {
    if (on) return stop();
    hush();
    setOn(true);
    const rec = await record({ maxSeconds: 60, pause: needsTime(getState().child?.needs ?? []) ? 6 : 4 });
    setOn(false);
    if (!rec) return;
    takes.set("free", { rec, suggestions: Promise.resolve(null) });
    done();
  };
  return (
    <main className="kid center">
      <Tui mood={on ? "listening" : "happy"} size={200} />
      <h1>Last one! What do you love most?</h1>
      <p className="kid-lead">Tell Tui all about it.</p>
      <MicButton on={on} level={level} onClick={listen} label={on ? "Tap when done" : "My turn"} />
      {!on && <button className="btn quiet" onClick={done}>Skip</button>}
      <p className="kid-note">{error}</p>
    </main>
  );
}

function Review({ takes, done }: { takes: Map<string, Take>; done: (w: CheckedWord[]) => void }) {
  const [ready, setReady] = useState<Map<string, Suggestion[] | null> | null>(null);
  const [heard, setHeard] = useState<Record<string, string>>({});
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const started = useRef(false);
  if (!started.current) {
    started.current = true;
    void Promise.all(SENTENCES.map(async (s) => [s.id, (await takes.get(s.id)?.suggestions) ?? null] as const)).then((all) => setReady(new Map(all)));
  }
  if (!ready)
    return <main className="adult narrow"><h1>Listening back…</h1><p role="status">Tui is comparing each word with the ways children often say it. This happens on your device and can take a minute.</p></main>;

  // A skipped sentence was heard by nobody, so its words stay "can't tell".
  const said = SENTENCES.filter((s) => takes.has(s.id));
  const rows = said.flatMap((s) => s.targets.map((t, i) => ({ s, t, key: `${s.id}-${t.word}`, suggested: ready.get(s.id)?.[i] ?? null })));
  const asks = (r: (typeof rows)[number]) => r.suggested !== "clear" || opened[r.key];
  const left = rows.filter((r) => asks(r) && !heard[r.key]).length;
  return (
    <main className="adult narrow">
      <h1>What did you hear?</h1>
      <p>Play each one and pick what you heard. Tui shows its own guess after you pick, and your ear decides. Accents and home languages are not mistakes.</p>
      {said.map((s) => {
        const mine = rows.filter((r) => r.s === s);
        const quiet = mine.filter((r) => !asks(r));
        const rec = takes.get(s.id)?.rec;
        return (
          <section key={s.id} className="heard">
            <div className="row">
              {rec && <button className="chip" onClick={() => playRecording(rec)} aria-label={`Play: ${s.text}`}>▶ Play</button>}
              <strong>{s.text}</strong>
            </div>
            {mine.filter(asks).map((r) => (
              <fieldset key={r.key}>
                <legend>{r.t.word.toLowerCase()} {heard[r.key] && r.suggested && <span className="muted">{r.suggested === "unsure" ? "Tui wasn't sure" : `Tui guessed “${(r.suggested === "clear" ? r.t.word : r.suggested).toLowerCase()}”`}</span>}</legend>
                <div className="chips">
                  {[["clear", r.t.word], ...r.t.variants.map((v) => [v.heard, v.heard]), ...(r.t.ear ?? []).map((v) => [v.heard, v.heard === "slushy" ? `a slushy “${r.t.word}”` : v.heard]), ["other", "Something else"], ["unsure", "Can't tell"]].map(([id, label]) => (
                    <button key={id} className="chip" aria-pressed={heard[r.key] === id} onClick={() => setHeard({ ...heard, [r.key]: id })}>{id === "other" || id === "unsure" ? label : label.toLowerCase()}</button>
                  ))}
                </div>
              </fieldset>
            ))}
            {quiet.length > 0 && (
              <p className="muted">Sounded clear: {quiet.map((r) => <button key={r.key} className="link" onClick={() => setOpened({ ...opened, [r.key]: true })} aria-label={`Change ${r.t.word}`}>{r.t.word.toLowerCase()}</button>)}</p>
            )}
          </section>
        );
      })}
      <p role="status">{left ? `${left} ${left === 1 ? "word" : "words"} left to pick.` : "All done."}</p>
      <button className="btn" disabled={left > 0} onClick={() => done(SENTENCES.flatMap((s) => s.targets.map((t) => {
        const r = rows.find((x) => x.s === s && x.t === t);
        return { sentence: s.id, word: t.word, suggested: r?.suggested ?? null, heard: !r ? "unsure" : asks(r) ? heard[r.key] : "clear" };
      })))}>Continue</button>
    </main>
  );
}

function TalkQuestions({ name, rec, done }: { name: string; rec: Recording | null; done: (t: TalkAnswers) => Promise<void> }) {
  const [understood, setUnderstood] = useState<TalkAnswers["understood"] | null>(null);
  const [goals, setGoals] = useState<string[]>([]);
  const [otherLanguage, setOther] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <main className="adult narrow">
      <h1>Talking with other people</h1>
      {rec && (
        <section>
          <p>Here is {name} talking freely. Listen as if you had never met: would you follow it?</p>
          <button className="chip" onClick={() => playRecording(rec)}>▶ Play</button>
        </section>
      )}
      <fieldset>
        <legend>When {name} meets someone new, how much do they understand?</legend>
        {([["most", "Most or all of it"], ["half", "About half"], ["little", "Only a little"]] as const).map(([id, label]) => (
          <label key={id} className="check"><input type="radio" name="understood" checked={understood === id} onChange={() => setUnderstood(id)} /><span>{label}</span></label>
        ))}
      </fieldset>
      <fieldset>
        <legend>What is hard right now?</legend>
        {TALK_GOALS.map((g) => (
          <label key={g.id} className="check"><input type="checkbox" checked={goals.includes(g.id)} onChange={(e) => setGoals(e.target.checked ? [...goals, g.id] : goals.filter((x) => x !== g.id))} /><span>{g.text}</span></label>
        ))}
      </fieldset>
      <label className="check"><input type="checkbox" checked={otherLanguage} onChange={(e) => setOther(e.target.checked)} /><span>We speak another language or dialect at home</span></label>
      <button className="btn" disabled={!understood || busy} onClick={() => (setBusy(true), void done({ understood: understood!, goals, otherLanguage }))}>{busy ? "Making the plan…" : "Make the plan"}</button>
    </main>
  );
}
