import { useMemo, useState } from "react";
import { readsAloud } from "../audio/tell";
import { byDay, thenAndNow } from "../logic/chain";
import { playClip } from "../logic/clips";
import { getSummary, useAiReady } from "../logic/client";
import { noteBackup } from "../logic/backup";
import type { TextReply } from "../logic/api";
import { CUES } from "../logic/content";
import { EXPECTED_BY, readiness } from "../logic/norms";
import { SCENARIOS } from "../logic/scenarios";
import { FACES, faceOf } from "../logic/faces";
import { deleteChild, deleteMyClips, isSample, switchTo, update, useApp, useKids } from "../logic/store";
import { builtInSummary, weeklyStats } from "../logic/summaries";
import { ladderFor, NEEDS } from "../logic/needs";
import { guessScore, makeReport, newCode, reportLink } from "../logic/share";
import { week } from "../logic/tree";
import { SOUND_LABEL, type Trial } from "../logic/types";
import { KeepHint, OpenBackup, PasteHomework, SaveBackup } from "../ui/Backup";
import { ComfortPicker } from "../ui/ComfortPicker";
import { Icon } from "../ui/Icon";
import { Journey } from "../ui/Journey";
import { PlanView } from "../ui/PlanView";
import { Remind } from "../ui/Remind";
import { ShareBox } from "../ui/ShareBox";
import { Trend } from "../ui/Trend";
import { Week } from "../ui/Week";
import { Privacy } from "./Privacy";
import { AiChoices, Back, day, go, names, NeedPicker, SoundPicker, Toggle, WrittenBy } from "../ui/bits";

export function Family() {
  const app = useApp();
  const child = app.child!;
  const kids = useKids();
  const permissions = app.permissions!;
  const stats = useMemo(() => weeklyStats(app, Date.now()), [app]);
  const [summary, setSummary] = useState<TextReply | null>(null);
  const [writing, setWriting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reading, setReading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const aiReady = useAiReady();
  const now = Date.now();
  /** The same code every time, so a therapist sees one child and not a new one each week. */
  const code = app.homework?.id ?? app.shareId;
  const link = useMemo(() => (sharing ? reportLink(makeReport(app, code, Date.now()), location.origin) : ""), [sharing, app, code]);
  const shown = summary ?? { text: builtInSummary(stats), source: "built-in" as const };

  if (reading) return <Privacy back={() => setReading(false)} />;
  return (
    <main className="adult">
      <Back />
      {kids.length > 1 && (
        <div className="tabs" role="group" aria-label="Children">
          {kids.map((k, i) => <button key={k.kid} aria-pressed={k.kid === app.kid} onClick={() => switchTo(k.kid)}><span aria-hidden="true">{faceOf(k, i)}</span> {k.child!.nickname}</button>)}
        </div>
      )}
      <h1>{child.nickname}'s week {isSample(app) && <span className="tag">Sample data</span>}</h1>
      <section className="summary">
        <Week days={week(app, now)} goal={app.homework?.days ?? 3} />
        <p>{shown.text}</p>
        <div className="row">
          <button className="btn" aria-expanded={sharing} onClick={() => { if (!code) update(() => ({ shareId: newCode() })); setSharing(!sharing); }}><Icon name="share" /> Share with therapist</button>
          <WrittenBy source={shown.source} />
          {permissions.aiWriting && aiReady && (
            <button className="btn quiet" disabled={writing} onClick={async () => { setWriting(true); setSummary(await getSummary(stats)); setWriting(false); }}>
              {writing ? "Writing…" : "Write it with AI"}
            </button>
          )}
        </div>
        {sharing && (
          <ShareBox link={link} title="This week's report" reveal>
            <p>Your therapist scans this or opens the link. It holds practice numbers only: no name, no age, no recordings, nothing said in Talk Time. It travels inside the link, not through us, so send it only to them.</p>
          </ShareBox>
        )}
      </section>

      <div className="columns">
        <section>
          <h2>Sounds</h2>
          {child.sounds.length === 0 && <p>No sounds chosen.</p>}
          {child.sounds.map((s) => {
            const x = stats.sounds.find((y) => y.sound === s)!;
            return (
              <article key={s} className="stack sound-card">
                <Journey sound={s} level={app.levels[s]} percent={x.percent} decided={x.decided} guess={guessScore(app.guesses, s, now)}
                  waiting={readiness(s, child.age) === "wait" && !child.hasTherapist ? EXPECTED_BY[s] : null} />
                <ThenAndNow trials={app.trials.filter((t) => t.sound === s)} />
                <p><strong>How it's made:</strong> {CUES[s].how}</p>
                <details>
                  <summary>Day by day</summary>
                  <Trend points={byDay(app.trials.filter((t) => t.sound === s))} title={`${SOUND_LABEL[s]} on target, by practice day`} />
                </details>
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
          <p>A few short days beat one long one. Tui stops after 15 minutes on purpose, and nothing is lost by missing a day.</p>
          <details>
            <summary>Remind us</summary>
            <Remind days={app.homework?.days ?? 3} />
          </details>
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
            <summary>From the speech check on {day(app.checks.at(-1)!.t)}</summary>
            <PlanView result={app.checks.at(-1)!} />
          </details>
        ) : <p>No speech check yet.</p>}
        <details>
          <summary>Got new homework?</summary>
          <PasteHomework />
        </details>
        <button className="btn quiet" onClick={() => go("check")}>{app.checks.length ? "Do the check again" : "Do the speech check"}</button>
      </section>

      {!isSample(app) && (
        <section>
          <h2>Keep it safe</h2>
          <p>{names(kids)}'s practice lives only on this device. A backup lets you move it to another one. Recordings stay behind.</p>
          <KeepHint started />
          <SaveBackup kind="family" make={() => ({ kind: "family", t: Date.now(), state: app, others: kids.filter((k) => k.kid !== app.kid) })} />
          <details>
            <summary>Open a backup</summary>
            <OpenBackup />
          </details>
        </section>
      )}

      {!isSample(app) && (
        <section>
          <h2>Brothers and sisters</h2>
          {kids.length > 1 && <div className="row faces-small" role="group" aria-label={`${child.nickname}'s animal`}>{FACES.map((f) => <button key={f} type="button" className="face-chip" aria-label={`Animal ${f}`} aria-pressed={faceOf(app, kids.indexOf(app)) === f} onClick={() => update(() => ({ child: { ...child, face: f } }))}>{f}</button>)}</div>}
          <p>Each child gets their own sounds, homework and tree.</p>
          <button className="btn quiet" onClick={() => go("new")}><Icon name="plus" /> Add a child</button>
        </section>
      )}

      <section>
        <h2>Comfort</h2>
        <div className="stack">
          <Toggle on={readsAloud(child)} set={(aloud) => update(() => ({ child: { ...child, aloud } }))} title={`Read aloud to ${child.nickname}`}>Tui says what the screen says, with a soft chime for good news.</Toggle>
          <ComfortPicker />
        </div>
      </section>

      <section>
        <h2>Privacy</h2>
        <p><button type="button" className="link" onClick={() => setReading(true)}>What Tui keeps, and for how long</button></p>
        <div className="stack">
          <Toggle on={permissions.keepClips} set={(v) => {
            update(() => ({ permissions: { ...permissions, keepClips: v } }));
            if (!v) void deleteMyClips().then(() => update((s) => ({ trials: s.trials.map((t) => (t.hasClip ? { ...t, hasClip: false } : t)) })));
          }} title="Keep recordings">On this device, for 30 days, for you and your therapist. Turning this off deletes them now.</Toggle>
          <AiChoices value={permissions} set={(v) => update(() => ({ permissions: { ...permissions, ...v } }))} />
          {confirming ? (
            <div className="notice">
              <p>This deletes {child.nickname}'s practice, recordings and settings from this device. It can't be undone.</p>
              <div className="row">
                <button className="btn danger" onClick={() => (kids.length < 2 && noteBackup("family", undefined), void deleteChild().then(() => go("home")))}>Delete {kids.length > 1 ? child.nickname : "everything"}</button>
                <button className="btn quiet" onClick={() => setConfirming(false)}>Keep it</button>
              </div>
            </div>
          ) : (
            <button className="btn quiet" onClick={() => setConfirming(true)}>Delete {kids.length > 1 ? `${child.nickname}'s data` : "everything"}</button>
          )}
        </div>
      </section>
    </main>
  );
}

/** The same word weeks apart. No score beside it: a parent can hear for themselves. */
function ThenAndNow({ trials }: { trials: Trial[] }) {
  const [missing, setMissing] = useState(false);
  const pair = thenAndNow(trials);
  if (!pair) return null;
  return (
    <div className="then-now" role="group" aria-label={`Hear “${pair[0].text}” then and now`}>
      <strong>Hear “{pair[0].text}”</strong>
      {pair.map((t) => <button key={t.id} className="chip" onClick={() => void playClip(t.id).then((ok) => setMissing(!ok))}><Icon name="play" size={18} /> {day(t.t)}</button>)}
      {missing && <span className="muted" role="status">That recording is gone.</span>}
    </div>
  );
}
