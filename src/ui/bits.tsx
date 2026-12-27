import { useState, type ReactNode } from "react";
import { NEED_IDS, NEEDS, type Need } from "../logic/needs";
import { INFO, SOUND_GROUPS, type Sound } from "../logic/sounds";
import { useAiReady } from "../logic/client";
import { getState, isSample } from "../logic/store";
import type { AppState, Permissions } from "../logic/types";
import { Icon } from "./Icon";

export const go = (view: string) => {
  location.hash = view;
  window.scrollTo(0, 0);
};

export function Back({ to = "home", label = "Home" }: { to?: string; label?: string }) {
  return (
    <button className="back" onClick={() => go(to)}>
      <Icon name="back" /> {label}
    </button>
  );
}

/** Keeps young children out of adult areas, as app stores expect. It is not a security control. */
export function GrownUpGate({ children }: { children: ReactNode }) {
  const [[a, b]] = useState(() => [6 + Math.floor(Math.random() * 4), 3 + Math.floor(Math.random() * 6)]);
  const [open, setOpen] = useState(() => sessionStorage.getItem("grown-up") === "1" || isSample(getState()));
  const [answer, setAnswer] = useState("");
  const [wrong, setWrong] = useState(false);
  if (open) return children;
  return (
    <main className="adult narrow">
      <Back />
      <h1>Grown-ups only</h1>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          if (Number(answer) === a * b) {
            sessionStorage.setItem("grown-up", "1");
            setOpen(true);
          } else setWrong(true);
        }}
      >
        <label className="field">
          What is {a} × {b}?
          <input inputMode="numeric" autoFocus value={answer} onChange={(e) => (setAnswer(e.target.value), setWrong(false))} />
        </label>
        {wrong && <p className="error" role="alert">That is not it. Try again.</p>}
        <button className="btn">Open</button>
      </form>
    </main>
  );
}

export function Toggle({ on, set, title, children }: { on: boolean; set: (v: boolean) => void; title: string; children: ReactNode }) {
  return (
    <label className="toggle">
      <input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} />
      <span>
        <strong>{title}</strong>
        <span className="muted">{children}</span>
      </span>
    </label>
  );
}

/** Only worth saying where AI could have written it. */
export function WrittenBy({ source }: { source: "ai" | "built-in" }) {
  const ready = useAiReady();
  if (!ready && source !== "ai") return null;
  return <span className="tag">{source === "ai" ? "Written by AI" : "Built-in template"}</span>;
}

export type AiUse = Pick<Permissions, "aiTalk" | "aiWriting">;

/** Asked separately, because a family may want help with the weekly summary but no AI talking with their child. */
export function AiChoices({ value, set }: { value: AiUse; set: (v: Partial<AiUse>) => void }) {
  if (!useAiReady()) return <p className="muted">This version of Tui has no AI. Everything works without it, and nothing your child says or does is sent anywhere.</p>;
  return (
    <>
      <Toggle on={value.aiTalk} set={(v) => set({ aiTalk: v })} title="Let AI talk with my child">In Talk Time, AI answers your child freely. Off, Tui uses conversations we wrote. Sends what your child says, as typed-out text, and their age. Tui takes out the nickname and other details it recognizes, but it can miss some.</Toggle>
      <Toggle on={value.aiWriting} set={(v) => set({ aiWriting: v })} title="Let AI write for grown-ups">Explains the plan, and writes weekly summaries, therapist notes and word lists. Sends age, interests, what you told us you notice about their speech, and speech check and practice results. Never what your child says in Talk Time.</Toggle>
      <p className="muted">Both go through our server to Anthropic, the company that makes the AI. Recordings are never sent.</p>
    </>
  );
}

/** Every sound, with the way a parent might hear it go wrong. The rarer ones stay folded unless one is chosen. */
export function SoundPicker({ value, set }: { value: Sound[]; set: (v: Sound[]) => void }) {
  return SOUND_GROUPS.map((g, i) => {
    const boxes = (
      <div className="sound-list">
        {g.sounds.map((s) => (
          <label key={s} className="sound-tile">
            <input type="checkbox" className="sr" checked={value.includes(s)} onChange={(e) => set(e.target.checked ? [...value, s] : value.filter((x) => x !== s))} />
            <strong className={INFO[s].label.length > 3 ? "long" : ""}>{INFO[s].label}</strong> <span>{INFO[s].example}</span>
            {value.includes(s) && <span className="tile-tick"><Icon name="check" size={16} /></span>}
          </label>
        ))}
      </div>
    );
    return i === 0 ? <div key={g.title}>{boxes}</div> : <details key={g.title} open={g.sounds.some((s) => value.includes(s)) || undefined}><summary>{g.title}</summary>{boxes}</details>;
  });
}

export function NeedPicker({ value, set }: { value: Need[]; set: (v: Need[]) => void }) {
  return NEED_IDS.map((n) => (
    <label key={n} className="check">
      <input type="checkbox" checked={value.includes(n)} onChange={(e) => set(e.target.checked ? [...value, n] : value.filter((x) => x !== n))} />
      <span>{NEEDS[n].sign}</span>
    </label>
  ));
}

/** "Mika", "Mika and Sam", or "Mika, Sam and Lee". */
export const names = (kids: AppState[]): string => {
  const all = kids.map((k) => k.child!.nickname);
  return all.length < 2 ? all.join("") : `${all.slice(0, -1).join(", ")} and ${all.at(-1)}`;
};

/** "Dec 21", in the reader's own language. */
export const day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
