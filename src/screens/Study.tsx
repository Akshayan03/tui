import { useEffect, useMemo, useState } from "react";
import { playRecording } from "../logic/clips";
import { BackupError, unseal } from "../logic/backup";
import { compare, ENOUGH, fromCsv, GOAL, outcome, shuffled, toCsv, unpack, type Comparison, type Heard, type Judged, type Study as StudyFile, type StudyClip } from "../logic/study";
import { SOUND_LABEL, type Sound } from "../logic/types";
import { saveFile, WRONG } from "../ui/Backup";
import { Back } from "../ui/bits";
import { Icon } from "../ui/Icon";
import { Stat, Stats } from "../ui/Stat";

/** Judgments are saved as they are made, without the sound, so a closed tab doesn't lose an hour of listening. */
const KEY = "tui-study-v1";
type Answers = Record<string, Heard>;
const saved = (who: string): Answers => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, Answers>)[who] ?? {};
  } catch {
    return {};
  }
};
const keep = (who: string, answers: Answers) => {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(localStorage.getItem(KEY) ?? "{}"), [who]: answers }));
  } catch {
    // They can still finish and save the file.
  }
};

export function Study() {
  const [task, setTask] = useState<"listen" | "results">("listen");
  const [open, setOpen] = useState<{ who: string; clips: StudyClip[] } | null>(null);
  if (open) return <Listen {...open} leave={() => setOpen(null)} />;
  return (
    <main className="adult narrow">
      <Back to="therapist" label="Caseload" />
      <h1>Scoring study</h1>
      <p>Two therapists judge the same recordings. Neither sees Tui's answer, or each other's. Then this page compares all three.</p>
      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={task === "listen"} onClick={() => setTask("listen")}>Listen</button>
        <button role="tab" aria-selected={task === "results"} onClick={() => setTask("results")}>Results</button>
      </div>
      {task === "listen" ? <Open done={(who, clips) => setOpen({ who, clips })} /> : <Results />}
    </main>
  );
}

function Open({ done }: { done: (who: string, clips: StudyClip[]) => void }) {
  const [who, setWho] = useState("");
  const [password, setPassword] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form className="stack" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      setError("");
      const clips = new Map<string, StudyClip>();
      for (const file of files) {
        try {
          const c = await unseal(await file.text(), password);
          if (c.kind !== "study") throw new BackupError("not-a-backup");
          (c as StudyFile).clips.forEach((x) => clips.set(x.id, x));
        } catch (x) {
          setBusy(false);
          return setError(`${file.name}: ${x instanceof BackupError && x.reason === "wrong-password" ? WRONG[x.reason] : "this isn't a file of study recordings."}`);
        }
      }
      setBusy(false);
      if (!clips.size) return setError("There are no recordings in there.");
      done(who.trim().toUpperCase(), [...clips.values()]);
    }}>
      <label className="field">Your initials<input required maxLength={12} value={who} onChange={(e) => setWho(e.target.value)} autoComplete="off" /></label>
      <label className="field">Recordings<input type="file" multiple required onChange={(e) => (setFiles([...(e.target.files ?? [])]), setError(""))} /><small className="muted">Choose every child's file at once. They need the same password.</small></label>
      <label className="field">Password<input type="password" required autoComplete="off" value={password} onChange={(e) => (setPassword(e.target.value), setError(""))} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy || !files.length}>{busy ? "Opening…" : "Start listening"}</button>
    </form>
  );
}

function Listen({ who, clips, leave }: { who: string; clips: StudyClip[]; leave: () => void }) {
  const order = useMemo(() => shuffled(clips, who), [clips, who]);
  const [answers, setAnswers] = useState<Answers>(() => saved(who));
  const [at, setAt] = useState(() => { const i = order.findIndex((c) => !answers[c.id]); return i < 0 ? order.length : i; });
  const [played, setPlayed] = useState(false);
  const clip = order[at] as StudyClip | undefined;
  const play = () => {
    if (!clip) return;
    playRecording({ samples: unpack(clip.audio), rate: clip.rate });
    setPlayed(true);
  };
  const move = (to: number) => (setPlayed(false), setAt(to));
  const answer = (heard: Heard) => {
    if (!clip || !played) return;
    const next = { ...answers, [clip.id]: heard };
    setAnswers(next);
    keep(who, next);
    move(at + 1);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLButtonElement && (e.key === " " || e.key === "Enter")) return;
      if (e.key === " ") (e.preventDefault(), play());
      else if (e.key in KEYS) answer(KEYS[e.key]);
      else if (e.key === "Backspace" && at > 0) move(at - 1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  const rows = (): Judged[] => order.filter((c) => answers[c.id]).map((c) => ({ who, clip: c.id, child: c.child, sound: c.sound, level: c.level, text: c.text, heard: answers[c.id], tui: c.tui, score: c.score }));
  if (!clip)
    return (
      <main className="adult narrow">
        <h1>All {order.length} done. Thank you!</h1>
        <p>Save your answers and send the file to whoever is running the study. It has no recordings and no names in it.</p>
        <div className="row">
          <button className="btn" onClick={() => void saveFile(toCsv(rows()), `tui-study-${who}.csv`, "text/csv").catch(() => {})}><Icon name="save" /> Save my answers</button>
          <button className="btn quiet" onClick={() => move(order.length - 1)}>Go back one</button>
          <button className="btn quiet" onClick={leave}>Close</button>
        </div>
      </main>
    );
  return (
    <main className="adult narrow listen">
      <div className="row spread">
        <button className="back" onClick={() => (at ? move(at - 1) : leave())}><Icon name="back" /> {at ? "Last one" : "Close"}</button>
        <span className="muted">{at + 1} of {order.length}</span>
      </div>
      <progress max={order.length} value={at} aria-label="Recordings done" />
      <div className="center-stack">
        <p className="muted">Listening for {SOUND_LABEL[clip.sound]}</p>
        <h1 className="listen-word">{clip.text}</h1>
        <button className="btn big" onClick={play} autoFocus key={clip.id}><Icon name="play" size={26} /> {played ? "Again" : "Play"}</button>
        <div className="row">
          <button className="btn quiet" disabled={!played} onClick={() => answer("yes")}>Clear</button>
          <button className="btn quiet" disabled={!played} onClick={() => answer("not-yet")}>Not yet</button>
          <button className="btn quiet" disabled={!played} onClick={() => answer("unsure")}>Can't tell</button>
        </div>
        <p className="muted keys">Keys: <kbd>space</kbd> play, <kbd>1</kbd> clear, <kbd>2</kbd> not yet, <kbd>3</kbd> can't tell</p>
      </div>
    </main>
  );
}
const KEYS: Record<string, Heard> = { 1: "yes", 2: "not-yet", 3: "unsure" };

const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);

function Results() {
  const [sets, setSets] = useState<Judged[][]>([]);
  const [error, setError] = useState("");
  const [sound, setSound] = useState<Sound | "all">("all");
  const read = async (files: File[]) => {
    setError("");
    setSets([]);
    if (files.length !== 2) return setError("Choose both therapists' files together.");
    const both: Judged[][] = [];
    for (const f of files) {
      const rows = fromCsv(await f.text());
      if (!rows) return setError(`${f.name} isn't a file of study answers.`);
      both.push(rows);
    }
    if (both[0][0].who === both[1][0].who) return setError(`Both files are from ${both[0][0].who}. It takes two people.`);
    setSets(both);
  };
  const sounds = [...new Set(sets.flat().map((r) => r.sound))];
  const pick = (rows: Judged[]) => rows.filter((r) => sound === "all" || r.sound === sound);
  const c = sets.length === 2 ? compare(pick(sets[0]), pick(sets[1])) : null;
  return (
    <div className="stack">
      <label className="field">Both therapists' answers<input type="file" multiple accept=".csv,text/csv" onChange={(e) => void read([...(e.target.files ?? [])])} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      {sounds.length > 1 && (
        <div className="tabs" role="tablist" aria-label="Sound">
          {(["all", ...sounds] as const).map((s) => <button key={s} role="tab" aria-selected={s === sound} onClick={() => setSound(s)}>{s === "all" ? "All" : SOUND_LABEL[s]}</button>)}
        </div>
      )}
      {c && <Outcome c={c} names={[sets[0][0].who, sets[1][0].who]} />}
    </div>
  );
}

const points = (n: number) => `${Math.abs(Math.round(n))} ${n < 0 ? "below" : "above"}`;
/** Says what the numbers can and can't carry before anyone quotes them. */
function verdict(c: Comparison): string {
  if (!c.shared) return "These two files have no recordings in common.";
  switch (outcome(c)) {
    case "none": return "There is no recording that all three gave an answer for.";
    case "early": return `Too early to say. Aim for at least ${ENOUGH.clips} recordings judged by all three, from ${ENOUGH.children} children. This has ${c.people.total} from ${c.children}.`;
    case "as-often": return "Tui agrees with the therapists about as often as they agree with each other.";
    case "less-often": return `Tui agrees with the therapists less often than they agree with each other, by about ${Math.round(-c.gap!)} points.`;
    case "unclear": return "Not settled yet. More children would narrow it down.";
  }
}

function Outcome({ c, names: [a, b] }: { c: Comparison; names: [string, string] }) {
  return (
    <section className="stack">
      <h2>{verdict(c)}</h2>
      {c.people.total > 0 && (
        <>
          <Stats>
            <Stat value={pct(c.people.percent)} label={`${a} and ${b}`} note={kappa(c.people.kappa)} />
            <Stat value={pct(c.tuiA.percent)} label={`Tui and ${a}`} note={kappa(c.tuiA.kappa)} />
            <Stat value={pct(c.tuiB.percent)} label={`Tui and ${b}`} note={kappa(c.tuiB.kappa)} />
          </Stats>
          <table>
            <tbody>
              <tr><th scope="row">Wrong ones Tui passed</th><td>{c.passed.n} of {c.passed.of} that both heard as not yet</td></tr>
              <tr><th scope="row">Clear ones Tui missed</th><td>{c.missed.n} of {c.missed.of} that both heard as clear</td></tr>
              <tr><th scope="row">Tui wasn't sure</th><td>{c.asked} of {c.shared}, left to a grown-up</td></tr>
            </tbody>
          </table>
        </>
      )}
      {c.range && <p>Compared with how often the therapists agree with each other, Tui is {points(c.gap!)}. With other children, it would likely land between {points(c.range[0])} and {points(c.range[1])}. The goal is no more than {GOAL} below.</p>}
      <p className="muted">Agreement uses the {c.people.total} recordings where all three gave an answer. Kappa is agreement beyond luck: 0 is chance, 1 is perfect. The likely range counts children, not tries, because many tries from one child are not many children.</p>
    </section>
  );
}
const kappa = (k: number | null) => (k === null ? "kappa needs both answers" : `kappa ${k.toFixed(2).replace("-", "\u2212")}`);
