import { useEffect, useState } from "react";
import { hush, speak } from "../audio/voice";
import { newId, update, useApp } from "../logic/store";
import type { Feeling } from "../logic/types";
import { Back } from "../ui/bits";
import { Humkite } from "../ui/Humkite";

const READINGS = [
  { title: "The Boat", text: "A small boat went out on the big blue water. The wind was kind that day. It pushed the boat past the rocks and past the birds. When the moon came up, the boat turned for home." },
  { title: "Pancake Day", text: "On Sunday we made pancakes. Mine looked like a cat. My brother made one that looked like nothing at all. We ate the nothing pancake first. It was the best one." },
  { title: "The Quiet Hill", text: "At the top of the hill you can hear everything. You can hear the train far away. You can hear the grass move. If you wait, you can hear your own breath, in and out." },
];
const SCRIPTS = [
  "I stutter. Give me a second and I'll get there.",
  "Please don't finish my words. I like to say them.",
  "It's called stuttering. It's just how I talk.",
  "I'm not nervous. I'm just stuck on a word.",
];

/** For children who stutter. Nothing here records, counts or scores a stutter, on purpose. */
export function MyTalk() {
  const [tab, setTab] = useState<"ladder" | "read" | "words">("ladder");
  useEffect(() => hush, []);
  return (
    <main className="kid">
      <Back />
      <h1>My Talk</h1>
      <p className="kid-lead">What you say matters more than how smooth it is.</p>
      <div className="tabs" role="tablist">
        {([["ladder", "Brave ladder"], ["read", "Read together"], ["words", "Words for it"]] as const).map(([id, name]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => (hush(), setTab(id))}>{name}</button>
        ))}
      </div>
      {tab === "ladder" ? <Ladder /> : tab === "read" ? <ReadTogether /> : <Words />}
    </main>
  );
}

function Ladder() {
  const { ladder } = useApp();
  const [asking, setAsking] = useState<string | null>(null);
  const [text, setText] = useState("");
  const finish = (id: string, feeling: Feeling) => {
    update((s) => ({ ladder: s.ladder.map((l) => (l.id === id ? { ...l, done: { t: Date.now(), feeling } } : l)) }));
    setAsking(null);
  };
  return (
    <section>
      <p>Start with one that feels easy. It counts if you did it, stutter or no stutter.</p>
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
      <p>Humkite reads and you read along, both at once. Many people who stutter find that talking together feels easy.</p>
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
        <Humkite mood={at === null ? "calm" : "talking"} size={90} />
        <button className="btn big" onClick={at === null ? play : hush}>{at === null ? "Read with me" : "Stop"}</button>
      </div>
    </section>
  );
}

function Words() {
  return (
    <section>
      <p>Some things you can say when you want people to know. Pick one, change it, make it yours.</p>
      <ul className="scripts">
        {SCRIPTS.map((s) => <li key={s}><span>{s}</span><button className="chip" onClick={() => speak(s, { rate: 0.95 })}>Hear it</button></li>)}
      </ul>
    </section>
  );
}
