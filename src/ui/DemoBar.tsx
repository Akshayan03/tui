import { useEffect, useState } from "react";
import { setSampleCases } from "../logic/caseload";
import { DEMO_STEPS } from "../logic/demo";
import { sampleCases, sampleState } from "../logic/sample";
import { deleteEverything, isSample, startDemo, useApp } from "../logic/store";
import { go } from "./bits";
import { Icon } from "./Icon";

/** Opens the demo from its first step. Returns false if a real child is set up here, whose data it must not touch. */
export function openDemo(): boolean {
  const now = Date.now();
  if (!startDemo(sampleState(now))) return false;
  setSampleCases(sampleCases(now));
  go("home");
  return true;
}

export const closeDemo = async () => {
  setSampleCases([]);
  await deleteEverything();
  go("home");
};

/** Walks through the two-minute story. The app underneath is the real one, so a presenter can wander off and come back. */
export function DemoBar({ at }: { at: string }) {
  const demo = isSample(useApp());
  const [n, setN] = useState(0);
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const here = DEMO_STEPS.findIndex((s) => s.view === at || (s.view.includes("/") && s.view.split("/")[0] === at.split("/")[0]));
    if (here >= 0) setN(here);
  }, [at]);
  const move = (to: number) => {
    if (to < 0 || to >= DEMO_STEPS.length) return;
    setN(to);
    go(DEMO_STEPS[to].view);
  };
  useEffect(() => {
    if (!demo) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, [role=radiogroup]")) return;
      if (e.key === "ArrowRight") move(n + 1);
      if (e.key === "ArrowLeft") move(n - 1);
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  useEffect(() => {
    document.documentElement.toggleAttribute("data-demo", demo);
  }, [demo]);
  if (!demo) return null;
  const step = DEMO_STEPS[n];
  if (!open) return <button className="demo-pill" onClick={() => setOpen(true)}>Demo {n + 1}/{DEMO_STEPS.length}</button>;
  return (
    <aside className="demo-bar" aria-label="Demo guide">
      <button className="icon-btn" aria-label="Previous demo step" disabled={n === 0} onClick={() => move(n - 1)}><Icon name="back" /></button>
      <button className="demo-text" onClick={() => setOpen(false)} aria-label={`${step.title}. ${step.say} Hide this guide`}>
        <strong>{step.title}</strong> <span>{step.say}</span>
        <span className="demo-dots" aria-hidden="true">{DEMO_STEPS.map((s, i) => <i key={s.id} className={i === n ? "on" : ""} />)}</span>
      </button>
      {n + 1 < DEMO_STEPS.length
        ? <button className="icon-btn next" aria-label="Next demo step" onClick={() => move(n + 1)}><Icon name="next" /></button>
        : <button className="icon-btn next" aria-label="Start the demo again" onClick={() => openDemo()}><Icon name="again" /></button>}
      <button className="icon-btn" aria-label="Leave the demo" onClick={() => void closeDemo()}><Icon name="close" /></button>
    </aside>
  );
}
