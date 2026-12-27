import { useState, type FormEvent } from "react";
import { BackupError, lastBackup, MIN_PASSWORD, noteBackup, seal, unseal, type Contents } from "../logic/backup";
import { mergeCases, setSampleCases } from "../logic/caseload";
import { howToKeep, install } from "../logic/keep";
import { findHomework } from "../logic/share";
import { isHere, restore } from "../logic/store";
import { day, go, names } from "./bits";
import { Icon } from "./Icon";

/** Phones and tablets hand files over through the share sheet. Computers save them. */
export async function saveFile(text: string, name: string, type: "application/json" | "text/csv" | "text/calendar") {
  const file = new File([text], name, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] });
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const NAMES = { family: "backup", caseload: "caseload", study: "recordings" };

export function SaveBackup({ kind, make, label = "Save a backup" }: { kind: Contents["kind"]; make: () => Contents | Promise<Contents>; label?: string }) {
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "done" | "failed">("idle");
  const last = lastBackup(kind);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setState("busy");
    try {
      const contents = await make();
      await saveFile(await seal(contents, password), `tui-${NAMES[kind]}-${new Date().toISOString().slice(0, 10)}.json`, "application/json");
      noteBackup(kind, contents.t);
      setAsking(false);
      setPassword("");
      setState("done");
    } catch (error) {
      // Closing the share sheet isn't a failure.
      setState(error instanceof DOMException && error.name === "AbortError" ? "idle" : "failed");
    }
  };
  if (!asking)
    return (
      <div className="row">
        <button className="btn quiet" onClick={() => (setAsking(true), setState("idle"))}><Icon name="save" /> {label}</button>
        <span className="muted" role="status">{state === "done" ? "Saved. Keep the password safe." : last ? `Last one: ${day(last)}` : "None yet"}</span>
      </div>
    );
  return (
    <form className="stack" onSubmit={save}>
      <label className="field">Choose a password for it
        <input type={show ? "text" : "password"} required minLength={MIN_PASSWORD} autoFocus autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <small className="muted">At least {MIN_PASSWORD} characters. Write it down. Nobody can open the file without it, not even us.</small>
      </label>
      <label className="check"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /><span>Show it</span></label>
      {state === "failed" && <p className="error" role="alert">That didn't save. Try again.</p>}
      <div className="row">
        <button className="btn" disabled={state === "busy"}>{state === "busy" ? "Locking…" : "Save"}</button>
        <button type="button" className="btn quiet" onClick={() => (setAsking(false), setPassword(""), setState("idle"))}>Cancel</button>
      </div>
    </form>
  );
}

export const WRONG: Record<BackupError["reason"], string> = {
  "not-a-backup": "That isn't a Tui backup.",
  "wrong-password": "That password doesn't open it.",
};

export function OpenBackup() {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  /** Opened, but a child in it is already here, so a grown-up has to say they may be replaced. */
  const [waiting, setWaiting] = useState<Extract<Contents, { kind: "family" }> | null>(null);
  const use = (c: Contents) => {
    if (c.kind === "study") return setError("Those are recordings for a scoring study. Open them from the Therapist page, under Scoring study.");
    if (c.kind === "caseload") mergeCases(c.cases);
    else {
      // Opened from inside the demo, its invented children must not stay behind in a real family's list.
      setSampleCases([]);
      if (!restore([c.state, ...(c.others ?? [])])) return setError("There isn't enough room on this device for that.");
    }
    go(c.kind === "caseload" ? "therapist" : "home");
  };
  const open = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const contents = await unseal(await file!.text(), password);
      if (contents.kind === "family" && [contents.state, ...(contents.others ?? [])].some(isHere)) setWaiting(contents);
      else use(contents);
    } catch (x) {
      setError(x instanceof BackupError ? WRONG[x.reason] : "That file couldn't be read.");
    }
    setBusy(false);
  };
  if (waiting)
    return (
      <div className="notice stack">
        <p>{names([waiting.state, ...(waiting.others ?? [])].filter(isHere))} already {waiting.others?.length ? "have" : "has"} practice on this device. This puts it back to how it was on {day(waiting.t)}.</p>
        <div className="row">
          <button className="btn danger" onClick={() => use(waiting)}>Replace</button>
          <button className="btn quiet" onClick={() => setWaiting(null)}>Keep what's here</button>
        </div>
      </div>
    );
  return (
    <form className="stack" onSubmit={open}>
      <label className="field">Backup file<input type="file" required onChange={(e) => (setFile(e.target.files?.[0] ?? null), setError(""))} /></label>
      <label className="field">Its password<input type="password" required autoComplete="off" value={password} onChange={(e) => (setPassword(e.target.value), setError(""))} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={busy || !file}>{busy ? "Opening…" : "Open"}</button>
    </form>
  );
}

/** A home screen app can't catch a scanned code: the camera always opens the browser. So links can be pasted too. */
export function PasteHomework() {
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  return (
    <form className="stack" onSubmit={(e) => {
      e.preventDefault();
      const code = findHomework(text);
      if (code) go(`homework=${code}`);
      else setBad(true);
    }}>
      <label className="field">Paste the link from your therapist<input required value={text} onChange={(e) => (setText(e.target.value), setBad(false))} autoComplete="off" /></label>
      {bad && <p className="error" role="alert">There is no complete homework in that. Copy the link again.</p>}
      <button className="btn">Open</button>
    </form>
  );
}

/** Only shown where the browser may clear Tui, and only what to do about it. */
export function KeepHint({ started }: { started: boolean }) {
  const [how, setHow] = useState(howToKeep);
  if (!how) return null;
  if (how === "prompt")
    return <button className="btn quiet" onClick={() => void install()?.then(() => setHow(howToKeep()))}><Icon name="phone" /> Add to home screen</button>;
  return (
    <div className="keep-hint">
      <Icon name="phone" size={28} />
      <div>
        <strong>{how === "ios" ? "Put Tui on your home screen" : "Put Tui in your Dock"}</strong>
        <p>{how === "ios" ? "Tap Share, then Add to Home Screen." : "In Safari's menu, choose File, then Add to Dock."} Safari can clear a site you haven't opened for a week.</p>
        {started && <p>It starts empty there, so save a backup here first and open it in the new one.</p>}
      </div>
    </div>
  );
}
