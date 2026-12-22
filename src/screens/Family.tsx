import { useMemo, useState } from "react";
import { getSummary } from "../logic/client";
import { deleteAllClips } from "../logic/clips";
import type { TextReply } from "../logic/api";
import { CUES } from "../logic/content";
import { EXPECTED_BY, readiness } from "../logic/norms";
import { SCENARIOS } from "../logic/scenarios";
import { deleteEverything, isSample, update, useApp } from "../logic/store";
import { builtInSummary, weeklyStats } from "../logic/summaries";
import { ladderFor, NEEDS } from "../logic/needs";
import { firstStep } from "../logic/sounds";
import { LEVEL_NAMES, SOUND_LABEL } from "../logic/types";
import { PlanView } from "../ui/PlanView";
import { Privacy } from "./Privacy";
import { AiChoices, Back, go, NeedPicker, SoundPicker, Toggle, WrittenBy } from "../ui/bits";

export function Family() {
  const app = useApp();
  const child = app.child!;
  const permissions = app.permissions!;
  const stats = useMemo(() => weeklyStats(app, Date.now()), [app]);
  const [summary, setSummary] = useState<TextReply | null>(null);
  const [writing, setWriting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reading, setReading] = useState(false);
  const shown = summary ?? { text: builtInSummary(stats), source: "built-in" as const };

  if (reading) return <Privacy back={() => setReading(false)} />;
  return (
    <main className="adult">
      <Back />
      <h1>{child.nickname}'s week {isSample(app) && <span className="tag">Sample data</span>}</h1>
      <section className="summary">
        <p>{shown.text}</p>
        <div className="row">
          <WrittenBy source={shown.source} />
          {permissions.aiWriting && (
            <button className="btn quiet" disabled={writing} onClick={async () => { setWriting(true); setSummary(await getSummary(stats)); setWriting(false); }}>
              {writing ? "Writing…" : "Write it with AI"}
            </button>
          )}
        </div>
      </section>

      <div className="columns">
        <section>
          <h2>Sounds</h2>
          {child.sounds.length === 0 && <p>No sounds chosen.</p>}
          {child.sounds.map((s) => {
            const x = stats.sounds.find((y) => y.sound === s)!;
            return (
              <article key={s} className="sound-row">
                <span className={SOUND_LABEL[s].length > 3 ? "letter wide" : "letter"}>{SOUND_LABEL[s]}</span>
                <div>
                  <strong>{readiness(s, child.age) === "wait" && !child.hasTherapist ? `Waiting until ${EXPECTED_BY[s]}` : `${app.levels[s] ? LEVEL_NAMES[app.levels[s]] : firstStep(s)} level`}</strong>
                  <p className="muted">{x.percent === null ? "Not enough tries at this level yet to say." : `${x.percent}% on target from ${x.decided} tries this week.`}</p>
                  <p>{CUES[s].how}</p>
                </div>
              </article>
            );
          })}
          <details>
            <summary>Change sounds</summary>
            <SoundPicker value={child.sounds} set={(sounds) => update(() => ({ child: { ...child, sounds } }))} />
          </details>
          <details>
            <summary>Change what you notice</summary>
            <NeedPicker value={child.needs} set={(needs) => update((s) => ({
              child: { ...child, needs },
              // Steps already done or added are kept.
              ladder: s.ladder.some((l) => l.done || !/^l\d+$/.test(l.id)) ? s.ladder : ladderFor(needs),
            }))} />
          </details>
        </section>

        <section>
          <h2>At home</h2>
          {child.needs.map((n) => (
            <div key={n}>
              <h3>{NEEDS[n].name}</h3>
              <p><strong>Do:</strong> {NEEDS[n].home.do}</p>
              <p><strong>Skip:</strong> {NEEDS[n].home.skip}</p>
              {(NEEDS[n].always || !child.hasTherapist) && <p className="muted">{NEEDS[n].see}</p>}
            </div>
          ))}
          {!child.needs.includes("stutter") && (
            <p>Answer what your child said first. Then, if a sound was clear, tell them you noticed. Leave the unclear ones alone in real talk.</p>
          )}
          <p>Two or three short days beat one long one. Tui stops after 15 minutes on purpose, and nothing is lost by missing a day.</p>
          {app.talks.length > 0 && (
            <>
              <h3>Talk Time</h3>
              <ul className="plain">
                {app.talks.slice(-4).reverse().map((t) => (
                  <li key={t.id}>{SCENARIOS.find((s) => s.id === t.scenario)?.title}{t.feeling && <span className="muted">, felt {t.feeling}</span>}</li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section>
        <h2>{child.nickname}'s plan</h2>
        {app.checks.length ? (
          <details>
            <summary>From the speech check on {new Date(app.checks.at(-1)!.t).toLocaleDateString()}</summary>
            <PlanView result={app.checks.at(-1)!} />
          </details>
        ) : <p>No speech check yet.</p>}
        <button className="btn quiet" onClick={() => go("check")}>{app.checks.length ? "Do the check again" : "Do the speech check"}</button>
      </section>

      <section>
        <h2>Privacy</h2>
        <p><button type="button" className="link" onClick={() => setReading(true)}>What Tui keeps, and for how long</button></p>
        <div className="stack">
          <Toggle on={permissions.keepClips} set={(v) => {
            update(() => ({ permissions: { ...permissions, keepClips: v } }));
            if (!v) void deleteAllClips().then(() => update((s) => ({ trials: s.trials.map((t) => (t.hasClip ? { ...t, hasClip: false } : t)) })));
          }} title="Keep recordings for our therapist">On this device, for 30 days. Turning this off deletes them now.</Toggle>
          <AiChoices value={permissions} set={(v) => update(() => ({ permissions: { ...permissions, ...v } }))} />
          {confirming ? (
            <div className="notice">
              <p>This deletes {child.nickname}'s practice, recordings and settings from this device. It can't be undone.</p>
              <div className="row">
                <button className="btn danger" onClick={() => void deleteEverything().then(() => go("home"))}>Delete everything</button>
                <button className="btn quiet" onClick={() => setConfirming(false)}>Keep it</button>
              </div>
            </div>
          ) : (
            <button className="btn quiet" onClick={() => setConfirming(true)}>Delete everything</button>
          )}
        </div>
      </section>
    </main>
  );
}
