import { useState, type ReactNode } from "react";
import type { Permissions } from "../logic/types";

export const go = (view: string) => {
  location.hash = view;
  window.scrollTo(0, 0);
};

export function Back({ to = "home", label = "Home" }: { to?: string; label?: string }) {
  return (
    <button className="back" onClick={() => go(to)}>
      <span aria-hidden="true">←</span> {label}
    </button>
  );
}

/** Keeps young children out of adult areas, as app stores expect. It is not a security control. */
export function GrownUpGate({ children }: { children: ReactNode }) {
  const [[a, b]] = useState(() => [6 + Math.floor(Math.random() * 4), 3 + Math.floor(Math.random() * 6)]);
  const [open, setOpen] = useState(() => sessionStorage.getItem("grown-up") === "1");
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

export function WrittenBy({ source }: { source: "ai" | "built-in" }) {
  return <span className="tag">{source === "ai" ? "Written by AI" : "Built-in template"}</span>;
}

export type AiUse = Pick<Permissions, "aiTalk" | "aiWriting">;

/** Asked separately, because a family may want help with the weekly summary but no AI talking with their child. */
export function AiChoices({ value, set }: { value: AiUse; set: (v: Partial<AiUse>) => void }) {
  return (
    <>
      <Toggle on={value.aiTalk} set={(v) => set({ aiTalk: v })} title="Let AI talk with my child">In Talk Time, AI answers your child freely. Off, Humkite uses conversations we wrote. Sends what your child says, as typed-out text, and their age. Humkite takes out the nickname and other details it recognizes, but it can miss some.</Toggle>
      <Toggle on={value.aiWriting} set={(v) => set({ aiWriting: v })} title="Let AI write for grown-ups">Explains the plan, and writes weekly summaries, therapist notes and word lists. Sends age, interests, whether your child stutters, and speech check and practice results. Never what your child says in Talk Time.</Toggle>
      <p className="muted">Both go through our server to Anthropic, the company that makes the AI. Recordings are never sent.</p>
    </>
  );
}
