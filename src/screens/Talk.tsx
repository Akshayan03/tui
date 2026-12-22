import { useEffect, useRef, useState } from "react";
import { prepareListening, transcribe } from "../audio/transcribe";
import { hush, speak } from "../audio/voice";
import { nextLine } from "../logic/client";
import { needsTime } from "../logic/needs";
import { introFor, SCENARIOS, type Scenario } from "../logic/scenarios";
import { newId, update, useApp } from "../logic/store";
import type { Feeling, TalkTurn } from "../logic/types";
import { Back, go } from "../ui/bits";
import { Tui } from "../ui/Tui";
import { MicButton } from "../ui/MicButton";
import { useMic } from "../ui/useMic";

/** Finished scenes in a day before Tui suggests stopping. */
const ENOUGH = 3;

export function Talk() {
  const today = useApp().talks.filter((t) => new Date(t.t).toDateString() === new Date().toDateString()).length;
  const [scenario, setScenario] = useState<Scenario | null>(null);
  if (scenario) return <Scene scenario={scenario} leave={() => setScenario(null)} />;
  return (
    <main className="kid">
      <Back />
      <h1>Talk Time</h1>
      <p className="kid-lead">{today >= ENOUGH ? "That was a lot of talking! Take a break. Real people would love to hear from you too." : "Pick something to try. Tui never scores how you talk here."}</p>
      <p>Tui is a computer that plays pretend. It is not a person.</p>
      <div className="scenes">
        {SCENARIOS.map((s) => (
          <button key={s.id} className="scene" onClick={() => setScenario(s)}>
            <span className="scene-icon" aria-hidden="true">{s.emoji}</span>
            <strong>{s.title}</strong>
            <span>{s.skill}</span>
          </button>
        ))}
      </div>
    </main>
  );
}

type Busy = "thinking" | "talking" | "listening" | "understanding" | null;
/** A spoken turn is shown as "You talked": a machine's wrong guess at a child's words would sting. */
type Line = TalkTurn & { spoken?: boolean };

function Scene({ scenario, leave }: { scenario: Scenario; leave: () => void }) {
  const app = useApp();
  const child = app.child!;
  const [lines, setLines] = useState<Line[]>([]);
  const [busy, setBusy] = useState<Busy>("talking");
  const [ended, setEnded] = useState<"scene" | "concern" | null>(null);
  const [note, setNote] = useState("");
  const { record, level, error } = useMic();
  const id = useRef(newId());
  const alive = useRef(true);
  const started = useRef(false);
  const end = useRef<HTMLDivElement>(null);

  const reply = async (soFar: Line[]) => {
    setBusy("thinking");
    const out = await nextLine({
      scenario: scenario.id, age: child.age,
      turns: soFar.map(({ who, text }) => ({ who, text: text.slice(0, 400) })),
    });
    if (!alive.current) return;
    const all: Line[] = [...soFar, { who: "tui", text: out.reply }];
    setLines(all);
    if (out.done)
      update((s) => ({
        talks: [...s.talks, { id: id.current, t: Date.now(), scenario: scenario.id, childTurns: all.filter((l) => l.who === "child").length, concern: out.concern ?? undefined }],
      }));
    setBusy("talking");
    await speak(out.reply, { rate: 0.95 });
    if (!alive.current) return;
    setBusy(null);
    if (out.done) setEnded(out.concern ? "concern" : "scene");
  };

  useEffect(() => {
    alive.current = true;
    if (!started.current) {
      started.current = true;
      setBusy("talking");
      void speak(introFor(scenario), { rate: 0.95 }).then(() => {
        if (alive.current) void reply([]);
      });
      // Start fetching the listening model early. If it fails, the tap answers still work.
      void prepareListening().catch(() => {});
    }
    return () => {
      alive.current = false;
      hush();
    };
  }, []);
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would treat as a clean-up.
    end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [lines, busy]);

  const say = (text: string, spoken = false) => {
    setNote("");
    const next: Line[] = [...lines, { who: "child", text, spoken }];
    setLines(next);
    void reply(next);
  };

  const listen = async () => {
    setNote("");
    setBusy("listening");
    // Long pauses are part of how some children talk. Tui waits them out.
    const rec = await record({ maxSeconds: 25, pause: needsTime(child.needs) ? 4 : 2.2 });
    if (!alive.current) return;
    if (!rec) return setBusy(null);
    setBusy("understanding");
    try {
      const text = await transcribe(rec);
      if (!alive.current) return;
      if (!text) {
        setBusy(null);
        return setNote("Tui's ears missed that. Say it again, or tap an answer.");
      }
      say(text, true);
    } catch {
      if (!alive.current) return;
      setBusy(null);
      setNote("Tui's ears are not working right now. You can tap an answer.");
    }
  };

  const rate = (feeling: Feeling) => {
    update((s) => ({ talks: s.talks.map((t) => (t.id === id.current ? { ...t, feeling } : t)) }));
    go("home");
  };

  const asked = Math.max(0, lines.filter((l) => l.who === "tui").length - 1);
  const choices = scenario.choices[Math.min(asked, scenario.choices.length - 1)];
  const mood = busy === "talking" ? "talking" : busy === "listening" ? "listening" : busy ? "thinking" : "calm";
  return (
    <main className="kid talk-scene">
      <button className="back" onClick={leave}><span aria-hidden="true">←</span> Leave</button>
      <div className="talk-head">
        <Tui mood={mood} size={120} />
        <div><h1>{scenario.title}</h1><p>{introFor(scenario)}</p></div>
      </div>
      <div className="lines" aria-live="polite">
        {lines.map((l, i) => <p key={i} className={`line ${l.who}`}>{l.spoken ? "You talked" : l.text}</p>)}
        {busy === "thinking" && <p className="line tui wait">…</p>}
        <div ref={end} />
      </div>
      {ended === "concern" ? (
        <section className="actions">
          <a className="btn big" href="https://988lifeline.org" target="_blank" rel="noreferrer">Talk to someone at 988</a>
          <button className="btn big alt" onClick={() => go("home")}>Go home</button>
        </section>
      ) : ended ? (
        <section className="actions">
          <h2>How did that talk feel?</h2>
          <div className="row">
            <button className="btn big" onClick={() => rate("easy")}>🙂 Easy</button>
            <button className="btn big alt" onClick={() => rate("okay")}>😐 Okay</button>
            <button className="btn big alt" onClick={() => rate("hard")}>😮‍💨 Hard</button>
          </div>
        </section>
      ) : (
        <section className="actions">
          <MicButton on={busy === "listening"} level={level} onClick={listen} disabled={busy !== null} label={busy === "listening" ? "Take all the time you like" : busy === "understanding" ? "Got it" : "Talk"} />
          <div className="chips">
            {choices.map((c) => <button key={c} className="chip" disabled={busy !== null} onClick={() => say(c)}>{c}</button>)}
          </div>
          <p className="kid-note" role="status">{error ?? note}</p>
        </section>
      )}
    </main>
  );
}
