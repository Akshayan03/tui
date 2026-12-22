import { useEffect, useMemo, useRef, useState } from "react";
import { hush, sayItem } from "../audio/voice";
import type { Recording } from "../audio/recorder";
import { score, type Problem, type Verdict } from "../engine/score";
import { applyMove, asksSelfRating, BLOCK, DAILY_TRIALS, doneForToday, isBlockDone, moveAfter, showsFeedback, trialsToday, type Move } from "../logic/chain";
import { saveClip } from "../logic/clips";
import { CONTENT, CUES } from "../logic/content";
import { readiness } from "../logic/norms";
import { cap, firstStep, heardAs, INFO } from "../logic/sounds";
import { getState, newId, update, updateTrial, useApp } from "../logic/store";
import { isScored, LEVEL_NAMES, SOUND_LABEL, type Item, type Level, type Sound, type Trial } from "../logic/types";
import { Back, go } from "../ui/bits";
import { Tui } from "../ui/Tui";
import { LiveTarget } from "../ui/LiveTarget";
import { MicButton } from "../ui/MicButton";
import { useMic } from "../ui/useMic";

const PROBLEM: Record<Problem, string> = {
  quiet: "That was very quiet. Move a little closer and try again.",
  clipped: "Wow, loud! Move back a little and try again.",
  short: "That one got cut off. Try again.",
  noisy: "It is noisy here. Try again in a quieter spot.",
  unclear: "Tui missed that one. Try again.",
  "mic-range": "This microphone can't hear S well. A grown-up can listen instead.",
};

type Phase =
  | { at: "ready"; note?: string }
  | { at: "listening" }
  | { at: "rate"; trial: Trial }
  | { at: "grown-up"; trial: Trial }
  | { at: "feedback"; trial: Trial; shown: boolean }
  | { at: "block"; move: Move; level: Level };

function itemsFor(sound: Sound, level: Level): Item[] {
  const custom = getState().packs.filter((p) => p.sound === sound && p.level === level).flatMap((p) => p.items);
  return [...custom, ...CONTENT[sound][level]];
}

export function Practice() {
  const app = useApp();
  const child = app.child!;
  const ready = child.sounds.filter((s) => readiness(s, child.age) === "practice" || child.hasTherapist);
  const [sound, setSound] = useState<Sound | null>(ready.length === 1 ? ready[0] : null);

  if (doneForToday(app.trials, Date.now()))
    return (
      <main className="kid center">
        <Tui mood="happy" size={210} />
        <h1>That is enough for today.</h1>
        <p className="kid-lead">Your mouth did a lot of work. Resting helps it learn.</p>
        <button className="btn big" onClick={() => go("home")}>Go home</button>
      </main>
    );
  if (!sound)
    return (
      <main className="kid center">
        <Back />
        <h1>{ready.length ? "Pick a sound" : "No sounds to practice yet"}</h1>
        {ready.length === 0 && <p className="kid-lead">Talk Time is open. A grown-up can choose sounds in the Family page.</p>}
        <div className="sound-picks">
          {ready.map((s) => (
            <button key={s} className="sound-pick" onClick={() => setSound(s)}>
              <span className={SOUND_LABEL[s].length > 3 ? "long" : ""}>{SOUND_LABEL[s]}</span>
              <small>{app.levels[s] ? LEVEL_NAMES[app.levels[s]] : firstStep(s)}</small>
            </button>
          ))}
        </div>
      </main>
    );
  if (isScored(sound) && !app.voice)
    return (
      <main className="kid center">
        <Back />
        <Tui size={180} />
        <h1>Tui has to hear your voice first.</h1>
        <button className="btn big" onClick={() => go("warmup")}>Warm up</button>
      </main>
    );
  return <Block key={sound} sound={sound} />;
}

function Block({ sound }: { sound: Sound }) {
  const app = useApp();
  const level = app.levels[sound];
  const [phase, setPhase] = useState<Phase>({ at: "ready" });
  const [verdicts, setVerdicts] = useState<Verdict[]>([]);
  const [round, setRound] = useState(0);
  const { record, stop, mic, level: loudness, error } = useMic();
  const heardModel = useRef("");
  const voice = app.voice;
  const byEngine = isScored(sound) && voice !== null && (sound === "r" || voice.shCentroid !== null);

  const items = useMemo(() => {
    const list = itemsFor(sound, level);
    const start = (round * BLOCK) % list.length;
    return [...list.slice(start), ...list.slice(0, start)];
  }, [sound, level, round]);
  const item = items[verdicts.length % items.length];

  useEffect(() => hush, []);
  // Say each new item once before the child tries it.
  useEffect(() => {
    const key = `${round}-${verdicts.length}-${item.text}`;
    if (phase.at !== "ready" || heardModel.current === key) return;
    heardModel.current = key;
    void sayItem(item);
  }, [phase, item, round, verdicts.length]);

  const settle = (trial: Trial) => {
    const next = [...verdicts, trial.verdict];
    setVerdicts(next);
    if (!isBlockDone(next)) return setPhase({ at: "ready" });
    const move = moveAfter(next);
    const to = applyMove(level, move);
    setPhase({ at: "block", move: to === level ? "stay" : move, level: to });
  };

  const afterDecision = (trial: Trial) => setPhase({ at: "feedback", trial, shown: showsFeedback(level, verdicts.length) });

  const save = (trial: Trial, rec: Recording) => {
    const keep = getState().permissions?.keepClips === true;
    update((s) => ({ trials: [...s.trials, { ...trial, hasClip: keep }] }));
    if (keep) void saveClip(trial.id, rec).catch(() => updateTrial(trial.id, { hasClip: false }));
  };

  const listen = async () => {
    if (phase.at === "listening") {
      stop();
      return setPhase({ at: "ready" });
    }
    hush();
    setPhase({ at: "listening" });
    const rec = await record({ maxSeconds: level >= 3 ? 8 : 4, pause: level >= 3 ? 1.2 : 0.7 });
    if (!rec) return setPhase({ at: "ready" });
    const base: Trial = { id: newId(), t: Date.now(), sound, level, text: item.text, verdict: "close", decidedBy: "grown-up" };
    if (byEngine) {
      const result = score(sound as "r" | "s", rec.samples, rec.rate, voice!);
      if (!result.ok) return setPhase({ at: "ready", note: PROBLEM[result.problem] });
      const trial: Trial = { ...base, verdict: result.verdict, decidedBy: "engine", engine: { verdict: result.verdict, score: result.score } };
      save(trial, rec);
      if (asksSelfRating(level)) return setPhase({ at: "rate", trial });
      return trial.verdict === "close" ? setPhase({ at: "grown-up", trial }) : afterDecision(trial);
    }
    save(base, rec);
    setPhase(asksSelfRating(level) ? { at: "rate", trial: base } : { at: "grown-up", trial: base });
  };

  const rate = (trial: Trial, self: "yes" | "not-sure") => {
    updateTrial(trial.id, { self });
    const rated = { ...trial, self };
    if (rated.verdict === "close") setPhase({ at: "grown-up", trial: rated });
    else afterDecision(rated);
  };

  const decide = (trial: Trial, verdict: Verdict) => {
    updateTrial(trial.id, { verdict, decidedBy: "grown-up" });
    if (verdict === "close") settle({ ...trial, verdict });
    else afterDecision({ ...trial, verdict });
  };

  const today = trialsToday(app.trials, Date.now()).length;

  if (phase.at === "block") {
    const text = {
      up: `You moved up to ${LEVEL_NAMES[phase.level].toLowerCase()}s!`,
      stay: level === 4 && moveAfter(verdicts) === "up" ? `I heard ${heardAs(sound)} in whole sentences!` : "Good work. One more round here.",
      down: "Let's make it easier and build back up.",
    }[phase.move];
    return (
      <main className="kid center">
        <Tui mood="happy" size={200} />
        <Dots verdicts={verdicts} />
        <h1>{text}</h1>
        <button
          className="btn big"
          onClick={() => {
            update((s) => ({ levels: { ...s.levels, [sound]: phase.level } }));
            setVerdicts([]);
            setRound((r) => r + 1);
            setPhase({ at: "ready" });
          }}
        >
          Keep going
        </button>
        <button
          className="btn quiet"
          onClick={() => {
            update((s) => ({ levels: { ...s.levels, [sound]: phase.level } }));
            go("home");
          }}
        >
          Stop here
        </button>
      </main>
    );
  }

  const listening = phase.at === "listening";
  const showLive = byEngine && level <= 1;
  return (
    <main className="kid practice">
      <header className="practice-top">
        <Back />
        <Dots verdicts={verdicts} />
        <span className="muted">{today} of {DAILY_TRIALS} today</span>
      </header>

      <section className="stage">
        {showLive ? <LiveTarget mic={mic} sound={sound as "r" | "s"} voice={voice!} active={listening} /> : item.emoji && <div className="picture" aria-hidden="true">{item.emoji}</div>}
        <p className={`kid-word ${item.text.length > 14 ? "long" : ""}`}><Marked text={item.text} sound={sound} /></p>
      </section>

      <section className="actions" aria-live="polite">
        {(phase.at === "ready" || listening) && (
          <>
            <MicButton on={listening} level={loudness} onClick={listen} label={listening ? "Listening" : "My turn"} />
            {!listening && (item.speak === null ? <p className="kid-note">Grown-up, say this one first. Tui can't say it well.</p> : <button className="btn quiet" onClick={() => sayItem(item)}>Hear it</button>)}
            <p className="kid-note">{error ?? (phase.at === "ready" && phase.note) ?? (level <= 1 ? CUES[sound].how : "")}</p>
          </>
        )}
        {phase.at === "rate" && (
          <>
            <h2>What did you hear?</h2>
            <div className="row">
              <button className="btn big" onClick={() => rate(phase.trial, "yes")}>{cap(heardAs(sound))}</button>
              <button className="btn big alt" onClick={() => rate(phase.trial, "not-sure")}>Not sure</button>
            </div>
          </>
        )}
        {phase.at === "grown-up" && (
          <>
            <h2>{phase.trial.engine ? "Tui is not sure. " : ""}Grown-up, what did you hear?</h2>
            <div className="row">
              <button className="btn big" onClick={() => decide(phase.trial, "yes")}>{cap(heardAs(sound))}</button>
              <button className="btn big alt" onClick={() => decide(phase.trial, "not-yet")}>Not yet</button>
              <button className="btn quiet" onClick={() => decide(phase.trial, "close")}>Can't tell</button>
            </div>
          </>
        )}
        {phase.at === "feedback" && (
          <Feedback trial={phase.trial} shown={phase.shown} next={() => settle(phase.trial)} />
        )}
      </section>
    </main>
  );
}

function Feedback({ trial, shown, next }: { trial: Trial; shown: boolean; next: () => void }) {
  const yes = trial.verdict === "yes";
  return (
    <div className={`feedback ${shown ? (yes ? "good" : "soon") : ""}`}>
      <Tui mood={shown && yes ? "happy" : "calm"} size={92} />
      <div>
        {shown ? (
          <>
            <h2>{yes ? `Yes! That had ${heardAs(trial.sound)}.` : `Not ${heardAs(trial.sound)} yet.`}</h2>
            {yes && trial.self === "not-sure" && <p>Better than you thought!</p>}
            {!yes && <p>{CUES[trial.sound].how} {CUES[trial.sound].notThis}</p>}
          </>
        ) : (
          <>
            <h2>Got it.</h2>
            <p>No score on this one. Keep listening to yourself.</p>
          </>
        )}
      </div>
      <button className="btn big" autoFocus onClick={next}>Next</button>
    </div>
  );
}

function Dots({ verdicts }: { verdicts: Verdict[] }) {
  const decided = verdicts.filter((v) => v !== "close");
  return (
    <div className="dots" role="img" aria-label={`${decided.length} of ${BLOCK} done in this round`}>
      {Array.from({ length: BLOCK }, (_, i) => <span key={i} className={i < decided.length ? "full" : ""} />)}
    </div>
  );
}

/** Colors the letters that make the target sound. */
function Marked({ text, sound }: { text: string; sound: Sound }) {
  const m = INFO[sound].spelled && text.toLowerCase().match(INFO[sound].spelled);
  if (!m) return text;
  const end = m.index! + m[0].length;
  return <>{text.slice(0, m.index)}<mark>{text.slice(m.index, end)}</mark>{text.slice(end)}</>;
}
