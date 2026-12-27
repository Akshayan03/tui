import { useEffect, useState } from "react";
import { tell } from "../audio/tell";
import { hush } from "../audio/voice";
import { CUES } from "../logic/content";
import { dealTurns, hasPairs, tally, type Heard, type Turn, type Word } from "../logic/pairs";
import { readiness } from "../logic/norms";
import { SOUND_LABEL, type Sound } from "../logic/types";
import { getState, newId, update, useApp } from "../logic/store";
import { bloom } from "../logic/tree";
import { Back, go } from "../ui/bits";
import { Icon } from "../ui/Icon";
import { Reward } from "../ui/Reward";
import { Tui } from "../ui/Tui";

/**
 * The child says a secret word and a grown-up picks what they heard, without knowing which it was. A parent needs no
 * trained ear for that, and the child finds out what every speaker needs to know: did they understand me?
 */
export function Guess({ start }: { start?: string }) {
  const child = useApp().child!;
  const ready = child.sounds.filter((s) => hasPairs(s) && (readiness(s, child.age) === "practice" || child.hasTherapist));
  const [sound, setSound] = useState<Sound | null>(ready.find((s) => s === start) ?? (ready.length === 1 ? ready[0] : null));
  if (sound) return <Game key={sound} sound={sound} />;
  return (
    <main className="kid center">
      <Back />
      <h1>{ready.length ? "Guess Game" : "No guessing words yet"}</h1>
      {ready.length === 0 && <p className="kid-lead">Talk Time is open. A grown-up can choose sounds in the Family page.</p>}
      <div className="sound-picks">
        {ready.map((s) => <button key={s} className="sound-pick" onClick={() => setSound(s)}><span className={SOUND_LABEL[s].length > 3 ? "long" : ""}>{SOUND_LABEL[s]}</span></button>)}
      </div>
    </main>
  );
}

type Phase = "pass" | "secret" | "guess" | "reveal" | "end";

const Picture = ({ word, onClick }: { word: Word; onClick?: () => void }) => {
  const inside = <><span className="guess-face" aria-hidden="true">{word.emoji}</span><span className="guess-word">{word.text}</span></>;
  return onClick ? <button className="guess-card" onClick={onClick}>{inside}</button> : <div className="guess-card">{inside}</div>;
};

function Game({ sound }: { sound: Sound }) {
  const child = useApp().child!;
  const [turns] = useState(() => dealTurns(sound));
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<Phase>("pass");
  const [log, setLog] = useState<{ turn: Turn; heard: Heard }[]>([]);
  /** The child wants to try the same word again. Only the first guess is counted. */
  const [again, setAgain] = useState(false);
  const [last, setLast] = useState<Heard>("unsure");
  const [before, setBefore] = useState(0);
  const turn = turns[at];
  const secretIs: Heard = turn.secret === turn.target ? "target" : "other";

  useEffect(() => hush, []);
  // Never the secret itself: the grown-up is in the room.
  useEffect(() => {
    if (phase === "pass") tell(`${child.nickname}, it's a secret! Grown-up, look away.`);
    if (phase === "secret") hush();
    if (phase === "reveal") last === secretIs ? tell("It got through!", "good") : tell(last === "unsure" ? "That one was tricky to hear." : "Ooh, a mix-up!");
  }, [phase, at]);

  const pick = (heard: Heard) => {
    setLast(heard);
    if (!again) setLog([...log, { turn, heard }]);
    setPhase("reveal");
  };
  const next = () => {
    setAgain(false);
    if (at + 1 < turns.length) {
      setAt(at + 1);
      return setPhase("pass");
    }
    setBefore(getState().tree.flowers);
    update((s) => ({ guesses: [...s.guesses, { id: newId(), t: Date.now(), sound, ...tally(log) }], ...bloom(s, Date.now()) }));
    setPhase("end");
  };

  if (phase === "end") {
    const got = log.filter((x) => (x.turn.secret === x.turn.target ? "target" : "other") === x.heard).length;
    return (
      <main className="kid center">
        <Reward before={before} say={`${got} ${got === 1 ? "secret" : "secrets"} got through!`} />
        <h1>{got} {got === 1 ? "secret" : "secrets"} got through!</h1>
        <button className="btn big" onClick={() => go("home")}>Done</button>
      </main>
    );
  }
  return (
    <main className="kid center guess">
      <header className="practice-top">
        <Back />
        <div className="dots" role="img" aria-label={`Turn ${at + 1} of ${turns.length}`}>{turns.map((_, i) => <span key={i} className={i < at ? "full" : ""} />)}</div>
        <span />
      </header>
      {phase === "pass" && (
        <>
          <Tui mood="happy" size={170} />
          <h1>{child.nickname}, it's a secret!</h1>
          <p className="kid-lead">Grown-up, look away. No peeking!</p>
          <button className="btn big" onClick={() => setPhase("secret")}><Icon name="eye" size={26} /> Show me</button>
        </>
      )}
      {phase === "secret" && (
        <>
          <h1>Say it out loud</h1>
          <Picture word={turn.secret} />
          {again && <p className="kid-note">{secretIs === "target" ? CUES[sound].how : ""}</p>}
          <button className="btn big" onClick={() => setPhase("guess")}>I said it</button>
        </>
      )}
      {phase === "guess" && (
        <>
          <h1>Grown-up, what did you hear?</h1>
          <p className="kid-lead">Pick what you really heard, even if it seems silly.</p>
          {/* Alphabetical, so the layout never gives the answer away. */}
          <div className="guess-cards">{[["target", turn.target], ["other", turn.other]].sort((a, b) => (a[1] as Word).text.localeCompare((b[1] as Word).text)).map(([id, w]) => <Picture key={id as string} word={w as Word} onClick={() => pick(id as Heard)} />)}</div>
          <button className="btn quiet" onClick={() => pick("unsure")}>Couldn't tell</button>
        </>
      )}
      {phase === "reveal" && (
        <>
          {last === secretIs ? (
            <><Tui mood="happy" size={150} /><h1>It got through!</h1><Picture word={turn.secret} /></>
          ) : (
            <>
              <h1>{last === "unsure" ? "That one was tricky to hear." : "Ooh, a mix-up!"}</h1>
              <div className="guess-cards">
                <figure><Picture word={turn.secret} /><figcaption>The secret</figcaption></figure>
                {last !== "unsure" && <figure><Picture word={last === "target" ? turn.target : turn.other} /><figcaption>What was heard</figcaption></figure>}
              </div>
              {secretIs === "target" && <p className="kid-lead">{CUES[sound].how}</p>}
            </>
          )}
          <div className="row">
            <button className={`btn big ${last !== secretIs && !again ? "alt" : ""}`} onClick={next}>{at + 1 < turns.length ? "Next secret" : "Finish"}</button>
            {last !== secretIs && !again && <button className="btn big" onClick={() => (setAgain(true), setPhase("secret"))}>Try it again</button>}
          </div>
        </>
      )}
    </main>
  );
}
