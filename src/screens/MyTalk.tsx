import { useEffect, useRef, useState } from "react";
import { hush, speak } from "../audio/voice";
import { activitiesFor, linesFor, type Activity } from "../logic/needs";
import { newId, update, useApp } from "../logic/store";
import type { Feeling } from "../logic/types";
import { Back } from "../ui/bits";
import { Tui } from "../ui/Tui";

const READINGS = [
  { title: "The Boat", text: "A small boat went out on the big blue water. The wind was kind that day. It pushed the boat past the rocks and past the birds. When the moon came up, the boat turned for home." },
  { title: "Pancake Day", text: "On Sunday we made pancakes. Mine looked like a cat. My brother made one that looked like nothing at all. We ate the nothing pancake first. It was the best one." },
  { title: "The Quiet Hill", text: "At the top of the hill you can hear everything. You can hear the train far away. You can hear the grass move. If you wait, you can hear your own breath, in and out." },
];
/** Idea by idea. The gap between them is the thing being practiced. */
const PIECES = [
  ["I went to the park", "with my dad", "and we saw a duck."],
  ["First we made a cake", "then we ate it", "all of it!"],
  ["My favorite game", "is the one with the ball", "because it is fast."],
  ["Can I tell you something?", "I lost a tooth", "and I still have it."],
  ["After school", "I want to go home", "and draw a robot."],
];
const FIRST_WORDS = ["me", "no", "go", "more", "help", "home", "my turn", "I want it", "open it", "one more time"];
const THINGS = [
  { emoji: "🚒", name: "fire truck" }, { emoji: "☂️", name: "umbrella" }, { emoji: "🐧", name: "penguin" }, { emoji: "🪥", name: "toothbrush" },
  { emoji: "🍕", name: "pizza" }, { emoji: "🌋", name: "volcano" }, { emoji: "🚲", name: "bike" }, { emoji: "🐢", name: "turtle" },
];
const CLUES = ["It is a kind of…", "You use it to… or it can…", "You find it…", "It looks or feels…"];
const CARE = [
  { emoji: "💧", text: "Sip water through the day." },
  { emoji: "🚶", text: "Walk over to talk, so you don't have to shout." },
  { emoji: "👋", text: "Clap, wave or whistle to get someone's attention." },
  { emoji: "🤫", text: "Give your voice a quiet break after lots of loud play." },
  { emoji: "🥤", text: "Swallow or sip when your throat tickles, instead of clearing it." },
];

const TABS: Record<Activity, string> = { ladder: "Brave ladder", read: "Read together", pause: "Stop and go", together: "Say it together", describe: "Give me a clue", care: "Voice care", scripts: "Words for it" };

/** For everything that isn't one sound. Nothing here records, counts or scores how a child talks, on purpose. */
export function MyTalk() {
  const child = useApp().child!;
  const open = activitiesFor(child.needs, child.hasTherapist);
  const [picked, setTab] = useState<Activity | null>(null);
  const tab = picked ?? open[0];
  useEffect(() => hush, []);
  return (
    <main className="kid">
      <Back />
      <h1>My Talk</h1>
      <p className="kid-lead">What you say matters more than how it sounds.</p>
      {!tab && <p>Nothing is open here yet. A grown-up can look at the Family page.</p>}
      {open.length > 1 && (
        <div className="tabs" role="tablist">
          {open.map((id) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => (hush(), setTab(id))}>{TABS[id]}</button>)}
        </div>
      )}
      {tab === "ladder" && <Ladder quiet={child.needs.includes("quiet")} />}
      {tab === "read" && <ReadTogether />}
      {tab === "pause" && <StopAndGo soft={child.needs.includes("weak")} />}
      {tab === "together" && <SayTogether />}
      {tab === "describe" && <Clues />}
      {tab === "care" && <VoiceCare />}
      {tab === "scripts" && <Words lines={linesFor(child.needs)} />}
    </main>
  );
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** For fast or jumbled talking, and for speech that runs out of breath. */
function StopAndGo({ soft }: { soft: boolean }) {
  const [n, setN] = useState(0);
  const [at, setAt] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const run = useRef(0);
  const pieces = PIECES[n];
  useEffect(() => () => void run.current++, []);
  const play = async () => {
    const mine = ++run.current;
    setPlaying(true);
    for (let i = 0; i < pieces.length; i++) {
      if (mine !== run.current) return;
      setAt(i);
      await speak(pieces[i], { rate: 0.85 });
      await wait(700);
    }
    if (mine !== run.current) return;
    setPlaying(false);
    setAt(-1);
  };
  const move = (to: number) => { run.current++; hush(); setPlaying(false); setAt(-1); setN(to % PIECES.length); };
  return (
    <section className="center-stack">
      <p>{soft ? "Take a breath, then say one piece in your big, clear voice. Tap for the next piece." : "Say one piece. Stop. Then tap for the next piece. The stop is the cool part."}</p>
      <div className="beats" aria-live="polite">{pieces.map((p, i) => <span key={p} className={i === at ? "now" : i < at ? "said" : ""}>{p}</span>)}</div>
      <div className="row">
        <button className="btn big" disabled={playing} onClick={() => (at + 1 < pieces.length ? setAt(at + 1) : move(n + 1))}>{at < 0 ? "My turn" : at + 1 < pieces.length ? "Next piece" : "New one"}</button>
        <button className="btn quiet" onClick={playing ? () => move(n) : play}>{playing ? "Stop" : "Hear Tui do it"}</button>
      </div>
    </section>
  );
}

/** Listen, say it at the same time, then alone, with help taken away only when it goes well. Opens only with a therapist. */
function SayTogether() {
  const { myWords } = useApp();
  const words = [...myWords, ...FIRST_WORDS];
  const [n, setN] = useState(0);
  const [step, setStep] = useState<"listen" | "together" | "alone">("listen");
  const [adding, setAdding] = useState("");
  const word = words[n % words.length];
  const next = () => (hush(), setStep("listen"), setN((n + 1) % words.length));
  return (
    <section className="center-stack">
      <p>Grown-up: sit face to face so they can watch your mouth, and say it slowly along with Tui.</p>
      <p className="kid-word">{word}</p>
      {step === "listen" && <button className="btn big" onClick={() => void speak(word, { rate: 0.6 }).then(() => setStep("together"))}>1. Watch and listen</button>}
      {step === "together" && (
        <div className="row">
          <button className="btn big" onClick={() => void speak(word, { rate: 0.6 })}>2. Say it with Tui</button>
          <button className="btn quiet" onClick={() => (hush(), setStep("alone"))}>Ready to try alone</button>
        </div>
      )}
      {step === "alone" && (
        <>
          <h2>3. Your turn!</h2>
          <div className="row">
            <button className="btn big" onClick={next}>Got it. Next word</button>
            <button className="btn big alt" onClick={() => setStep("together")}>Together again</button>
          </div>
        </>
      )}
      <form className="row" onSubmit={(e) => {
        e.preventDefault();
        const text = adding.trim();
        if (text) update((s) => ({ myWords: [text, ...s.myWords.filter((w) => w !== text)].slice(0, 30) }));
        setAdding(""); setN(0); setStep("listen");
      }}>
        <label className="field grow">Add a word your therapist chose<input value={adding} maxLength={40} onChange={(e) => setAdding(e.target.value)} /></label>
        <button className="btn">Add</button>
      </form>
      {myWords.includes(word) && <button className="link" onClick={() => (update((s) => ({ myWords: s.myWords.filter((w) => w !== word) })), setN(0), setStep("listen"))}>Remove “{word}”</button>}
    </section>
  );
}

/** Talking around a word is how it often turns up. */
function Clues() {
  const [n, setN] = useState(0);
  const [clue, setClue] = useState(0);
  const thing = THINGS[n];
  return (
    <section className="center-stack">
      <p>Give clues so your grown-up can guess it. Don't say the word!</p>
      <div className="big-picture" role="img" aria-label={thing.name}>{thing.emoji}</div>
      <p className="kid-word long">{CLUES[clue]}</p>
      <div className="row">
        <button className="btn big" onClick={() => setClue((clue + 1) % CLUES.length)}>Another clue</button>
        <button className="btn quiet" onClick={() => void speak(CLUES[clue].replace("…", "").replace("…", ""), { rate: 0.9 })}>Hear it</button>
        <button className="btn quiet" onClick={() => (hush(), setClue(0), setN((n + 1) % THINGS.length))}>They got it! New one</button>
      </div>
    </section>
  );
}

function VoiceCare() {
  return (
    <section>
      <p>Your voice gets tired, like legs do. Here is how to look after it.</p>
      <ul className="scripts">{CARE.map((c) => <li key={c.text}><span>{c.emoji} {c.text}</span></li>)}</ul>
      <p className="muted">Grown-up: a hoarse voice that lasts 4 weeks needs a doctor to look at the voice box. Trouble breathing needs help now.</p>
    </section>
  );
}

function Ladder({ quiet }: { quiet: boolean }) {
  const { ladder } = useApp();
  const [asking, setAsking] = useState<string | null>(null);
  const [text, setText] = useState("");
  const finish = (id: string, feeling: Feeling) => {
    update((s) => ({ ladder: s.ladder.map((l) => (l.id === id ? { ...l, done: { t: Date.now(), feeling } } : l)) }));
    setAsking(null);
  };
  return (
    <section>
      <p>{quiet ? "Start with one that feels easy. A wave, a nod or a whisper counts." : "Start with one that feels easy. It counts if you did it, however it came out."}</p>
      <ol className="ladder">
        {ladder.map((step) => (
          <li key={step.id} className={step.done ? "done" : ""}>
            <span>{step.text}</span>
            {asking === step.id ? (
              <span className="row">
                {(["easy", "okay", "hard"] as const).map((f) => <button key={f} className="chip" onClick={() => finish(step.id, f)}>It was {f}</button>)}
              </span>
            ) : step.done ? (
              <button className="chip" onClick={() => setAsking(step.id)}>Did it! ({step.done.feeling})</button>
            ) : (
              <button className="chip" onClick={() => setAsking(step.id)}>I did it</button>
            )}
          </li>
        ))}
      </ol>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          update((s) => ({ ladder: [...s.ladder, { id: newId(), text: text.trim() }] }));
          setText("");
        }}
      >
        <label className="field grow">Add your own<input value={text} maxLength={80} onChange={(e) => setText(e.target.value)} /></label>
        <button className="btn">Add</button>
      </form>
    </section>
  );
}

function ReadTogether() {
  const [n, setN] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const story = READINGS[n];
  const play = async () => {
    setAt(0);
    await speak(story.text, { rate: 0.75, onWord: setAt });
    setAt(null);
  };
  let offset = 0;
  return (
    <section className="read">
      <p>Tui reads and you read along, both at once. Many people who stutter find that talking together feels easy.</p>
      <div className="chips">
        {READINGS.map((r, i) => <button key={r.title} className="chip" aria-pressed={i === n} onClick={() => (hush(), setAt(null), setN(i))}>{r.title}</button>)}
      </div>
      <p className="story">
        {story.text.split(" ").map((word, i) => {
          const from = offset;
          offset += word.length + 1;
          return <span key={i} className={at !== null && at >= from && at < offset ? "now" : ""}>{word} </span>;
        })}
      </p>
      <div className="row">
        <Tui mood={at === null ? "calm" : "talking"} size={90} />
        <button className="btn big" onClick={at === null ? play : hush}>{at === null ? "Read with me" : "Stop"}</button>
      </div>
    </section>
  );
}

function Words({ lines }: { lines: string[] }) {
  return (
    <section>
      <p>Some things you can say when you want people to know. Pick one, change it, make it yours.</p>
      <ul className="scripts">
        {lines.map((s) => <li key={s}><span>{s}</span><button className="chip" onClick={() => speak(s, { rate: 0.95 })}>Hear it</button></li>)}
      </ul>
    </section>
  );
}
