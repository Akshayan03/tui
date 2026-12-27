import { activeMinutes, BLOCK, DAILY_MINUTES, doneForToday, trialsToday } from "../logic/chain";
import { activitiesFor } from "../logic/needs";
import { readiness } from "../logic/norms";
import { hasPairs } from "../logic/pairs";
import { SCENARIOS } from "../logic/scenarios";
import { faceOf } from "../logic/faces";
import { useApp, useKids } from "../logic/store";
import { inWords } from "../logic/sounds";
import { visitorsFor } from "../logic/tree";
import { isScored, SOUND_LABEL } from "../logic/types";
import { go } from "../ui/bits";
import { Icon } from "../ui/Icon";
import { NextVisitor, Tree } from "../ui/Tree";

/** How much of a job is done, as a ring around its picture. */
const Ring = ({ part }: { part: number }) => (
  <svg className="ring" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="28" />
    <circle cx="32" cy="32" r="28" className="ring-on" strokeDasharray={`${Math.min(1, part) * 176} 176`} />
  </svg>
);

export function Home() {
  const app = useApp();
  const child = app.child!;
  const kids = useKids();
  const now = Date.now();
  const today = trialsToday(app.trials, now);
  const done = doneForToday(app.trials, now);
  const sounds = child.sounds.filter((s) => readiness(s, child.age) === "practice" || child.hasTherapist);
  const needsWarmUp = !app.voice && sounds.some(isScored);
  const isToday = (t: number) => new Date(t).toDateString() === new Date(now).toDateString();
  const plan = app.checks.at(-1)?.plan;
  const talked = app.talks.some((t) => isToday(t.t));
  const guessing = sounds.filter(hasPairs);
  const rounds = app.homework?.rounds ?? 2;
  const scene = plan && SCENARIOS.find((s) => s.id === plan.scenes[app.talks.length % plan.scenes.length]);

  // Today's part of the plan. Each one is a button that goes straight there.
  const jobs = [
    ...sounds.map((s) => {
      const n = Math.floor(today.filter((t) => t.sound === s && t.verdict !== "close").length / BLOCK);
      return { id: s as string, face: SOUND_LABEL[s], letter: true, text: `${cap(inWords(s))}, ${Math.min(n, rounds)} of ${rounds}`, label: `${inWords(s)}: ${Math.min(n, rounds)} of ${rounds} rounds done`, part: n / rounds, open: () => go(isScored(s) && !app.voice ? "warmup" : `practice/${s}`) };
    }),
    ...(guessing.length ? [{ id: "guess", face: "🤫", letter: false, text: "Guess Game", label: "Guess Game", part: app.guesses.some((g) => isToday(g.t)) ? 1 : 0, open: () => go("guess") }] : []),
    // Put off at setup. It stays here until it's done, because the plan is built on it.
    ...(!app.checks.length && !child.hasTherapist && !child.needs.includes("quiet") ? [{ id: "check", face: "🦜", letter: false, text: "Copycat", label: "Copycat, the speech check", part: 0, open: () => go("check") }] : []),
    { id: "talk", face: scene?.emoji ?? "💬", letter: false, text: scene && !talked ? scene.title : "Talk Time", label: `Talk Time${scene && !talked ? `: ${scene.title}` : ""}`, part: talked ? 1 : 0, open: () => go("talk") },
  ];
  const mine = activitiesFor(child.needs, child.hasTherapist).length > 0;
  return (
    <main className="home">
      <div className="sky">
        {kids.length > 1 && <button className="me" aria-label={`Playing as ${child.nickname}. Change who's playing`} onClick={() => go("who")}><span aria-hidden="true">{faceOf(app, kids.indexOf(app))}</span></button>}
        <button className="tree-button" onClick={() => go("tree")} aria-label={`Your tree: ${app.tree.flowers} flowers, ${visitorsFor(app.tree.flowers).length} visitors`}>
          <Tree flowers={app.tree.flowers} happy />
        </button>
        <div className="hello">
          <h1>Hi, {child.nickname}!</h1>
          <NextVisitor flowers={app.tree.flowers} />
        </div>
      </div>
      {app.therapistMessage && <p className="from-therapist"><span aria-hidden="true">💌</span> <span><span className="sr">From your therapist: </span>{app.therapistMessage}</span></p>}
      <nav className="jobs" aria-label="Today">
        {jobs.map((j) => (
          <button key={j.id} className={`job ${j.part >= 1 ? "done" : ""}`} onClick={j.open} aria-label={`${j.label}${j.part >= 1 ? ", done" : ""}`}>
            <span className="job-face"><Ring part={j.part} /><span className={j.letter ? (j.face.length > 3 ? "job-letter wide" : "job-letter") : "job-emoji"}>{j.face}</span>{j.part >= 1 && <span className="job-tick"><Icon name="check" size={18} /></span>}</span>
            <strong>{j.text}</strong>
          </button>
        ))}
        {mine && <button className="job" onClick={() => go("mytalk")}><span className="job-face"><span className="job-emoji">⛰️</span></span><strong>My Talk</strong></button>}
      </nav>
      <p className="today-note" role="status">{done ? "Practice is done for today. Rest helps it stick." : today.length ? `${Math.max(1, Math.round(activeMinutes(today)))} of ${DAILY_MINUTES} minutes` : ""}</p>
      <footer className="grown">
        {!needsWarmUp && app.voice && <button className="link" onClick={() => go("warmup")}><Icon name="again" /> Warm up</button>}
        <button className="link" onClick={() => go("family")}><Icon name="family" /> Family</button>
        <button className="link" onClick={() => go("therapist")}><Icon name="clipboard" /> Therapist</button>
      </footer>
    </main>
  );
}

const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
