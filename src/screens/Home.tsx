import { activeMinutes, BLOCK, DAILY_MINUTES, doneForToday, trialsToday } from "../logic/chain";
import { activitiesFor } from "../logic/needs";
import { SCENARIOS } from "../logic/scenarios";
import { useApp } from "../logic/store";
import { inWords } from "../logic/sounds";
import { isScored } from "../logic/types";
import { go } from "../ui/bits";
import { Tui } from "../ui/Tui";

export function Home() {
  const app = useApp();
  const child = app.child!;
  const now = Date.now();
  const today = trialsToday(app.trials, now);
  const done = doneForToday(app.trials, now);
  const needsWarmUp = !app.voice && child.sounds.some(isScored);
  // Today's part of the plan: one round of each focus sound, then one conversation.
  const plan = app.checks.at(-1)?.plan;
  const talkedToday = app.talks.filter((t) => new Date(t.t).toDateString() === new Date(now).toDateString());
  const scene = plan && SCENARIOS.find((s) => s.id === plan.scenes[app.talks.length % plan.scenes.length]);
  const steps = plan ? [
    ...child.sounds.map((s) => ({ text: `One round of ${inWords(s)}`, done: today.filter((t) => t.sound === s).length >= BLOCK })),
    ...(scene ? [{ text: talkedToday.length ? "Talk Time" : `Talk Time: ${scene.title}`, done: talkedToday.length > 0 }] : []),
  ] : [];
  return (
    <main className="home">
      <div className="sky">
        <Tui mood="happy" size={170} />
        <div>
          <h1>Hi, {child.nickname}!</h1>
          <p>{done ? "Practice is done for today. Talk Time is still open." : today.length ? `${Math.max(1, Math.round(activeMinutes(today)))} of ${DAILY_MINUTES} minutes so far.` : "What do you want to do?"}</p>
        </div>
      </div>
      {app.therapistMessage && <p className="from-therapist"><strong>From your therapist:</strong> {app.therapistMessage}</p>}
      {steps.length > 0 && (
        <section className="today">
          <strong>{steps.every((s) => s.done) ? "Today's plan is done!" : "Today's plan"}</strong>
          <ul>{steps.map((s) => <li key={s.text} className={s.done ? "done" : ""}>{s.done ? "✅" : "⬜"} {s.text}</li>)}</ul>
        </section>
      )}
      <nav className="doors" aria-label="Activities">
        {child.sounds.length > 0 && (
          <button className="door sound" onClick={() => go(needsWarmUp ? "warmup" : "practice")}>
            <span className="door-icon" aria-hidden="true">🪁</span>
            <strong>{needsWarmUp ? "Warm up" : "Sound practice"}</strong>
            <span>{needsWarmUp ? "Show Tui your voice" : "Make your sounds clear"}</span>
          </button>
        )}
        <button className="door talk" onClick={() => go("talk")}>
          <span className="door-icon" aria-hidden="true">💬</span>
          <strong>Talk Time</strong>
          <span>Try out real talking with Tui</span>
        </button>
        {activitiesFor(child.needs, child.hasTherapist).length > 0 && (
          <button className="door mine" onClick={() => go("mytalk")}>
            <span className="door-icon" aria-hidden="true">⛰️</span>
            <strong>My Talk</strong>
            <span>Your words, your way</span>
          </button>
        )}
      </nav>
      <footer className="grown">
        {app.voice && <button className="link" onClick={() => go("warmup")}>Warm up again</button>}
        <button className="link" onClick={() => go("family")}>Family</button>
        <button className="link" onClick={() => go("therapist")}>Therapist</button>
      </footer>
    </main>
  );
}
