import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { askAiStatus } from "./logic/client";
import { getCases } from "./logic/caseload";
import { expireClips } from "./logic/clips";
import { askToKeep } from "./logic/keep";
import { isSample, tidy, useApp, useKids } from "./logic/store";
import type { AppState } from "./logic/types";
import { Guess } from "./screens/Guess";
import { Home } from "./screens/Home";
import { HomeworkIn, ReportIn } from "./screens/Incoming";
import { Practice } from "./screens/Practice";
import { Privacy } from "./screens/Privacy";
import { Setup } from "./screens/Setup";
import { TreePage } from "./screens/TreePage";
import { WarmUp } from "./screens/WarmUp";
import { asksWho, Who } from "./screens/Who";
import { go, GrownUpGate } from "./ui/bits";
import { DemoBar, openDemo } from "./ui/DemoBar";
import { Tui } from "./ui/Tui";

// Pages the first screen doesn't need. They load on their own a moment later, so opening one is still instant.
const LATER = {
  Check: () => import("./screens/Check").then((m) => ({ default: m.Check })),
  Family: () => import("./screens/Family").then((m) => ({ default: m.Family })),
  MyTalk: () => import("./screens/MyTalk").then((m) => ({ default: m.MyTalk })),
  Study: () => import("./screens/Study").then((m) => ({ default: m.Study })),
  Talk: () => import("./screens/Talk").then((m) => ({ default: m.Talk })),
  Therapist: () => import("./screens/Therapist").then((m) => ({ default: m.Therapist })),
};
const Check = lazy(LATER.Check), Family = lazy(LATER.Family), MyTalk = lazy(LATER.MyTalk), Study = lazy(LATER.Study), Talk = lazy(LATER.Talk), Therapist = lazy(LATER.Therapist);

const view = () => location.hash.slice(1) || "home";
const TITLES: Record<string, string> = { practice: "Sound practice", guess: "Guess Game", talk: "Talk Time", mytalk: "My Talk", tree: "Your tree", family: "Family", therapist: "Therapist", check: "Speech check", warmup: "Warm up", privacy: "Privacy", study: "Scoring study", who: "Who's playing?", new: "Add a child" };

/** A crash should never leave a child looking at an empty page. */
class Recover extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false };
  static getDerivedStateFromError() {
    return { broken: true };
  }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <main className="kid center">
        <Tui size={180} />
        <h1>Oops. That was Tui's mistake, not yours.</h1>
        <button className="btn big" onClick={() => { go("home"); location.reload(); }}>Start again</button>
      </main>
    );
  }
}

export const App = () => <Recover><Screens /></Recover>;

function Screens() {
  const app = useApp();
  const [at, setAt] = useState(view);
  useEffect(() => {
    const change = () => {
      const next = view();
      // Leaving the adult pages locks them again.
      if (!/^(family|therapist|report|study|new)/.test(next)) sessionStorage.removeItem("grown-up");
      setAt(next);
    };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    void askAiStatus();
    tidy(Date.now());
    void expireClips(Date.now()).catch(() => {});
    const early = setTimeout(() => Object.values(LATER).forEach((load) => void load().catch(() => {})), 1200);
    return () => clearTimeout(early);
  }, []);

  const worthKeeping = (app.child !== null && !isSample(app)) || getCases().some((c) => !c.sample);
  useEffect(() => {
    if (worthKeeping) askToKeep();
  }, [worthKeeping]);

  const [page, arg] = at.split(/[/=]/, 2);
  const started = useRef(false);
  useEffect(() => {
    document.title = TITLES[page] ? `${TITLES[page]} · Tui` : "Tui";
    // A screen reader starts at the top of a new page, not on a button that is gone.
    if (started.current && !document.activeElement?.closest("main")) {
      const h = document.querySelector<HTMLElement>("main h1");
      h?.setAttribute("tabindex", "-1");
      h?.focus({ preventScroll: true });
    }
    started.current = true;
  }, [page]);
  return <><Suspense fallback={<main aria-busy="true" />}><Page key={app.kid} page={page} arg={arg} app={app} /></Suspense><DemoBar at={at} /></>;
}

function OpenDemo() {
  const [refused, setRefused] = useState(false);
  useEffect(() => setRefused(!openDemo()), []);
  if (!refused) return null;
  return (
    <main className="adult narrow">
      <h1>A real child is set up here</h1>
      <p>The demo would mix with their practice. Open this link in a private window instead.</p>
      <button className="btn" onClick={() => go("home")}>Go home</button>
    </main>
  );
}

function Page({ page, arg, app }: { page: string; arg?: string; app: AppState }) {
  const kids = useKids();
  const [asking, setAsking] = useState(asksWho);
  if (page === "privacy") return <Privacy />;
  if (page === "demo") return <OpenDemo />;
  if (page === "homework" && arg) return <HomeworkIn code={arg} />;
  if (page === "report" && arg) return <GrownUpGate key="r"><ReportIn code={arg} /></GrownUpGate>;
  // A therapist's own device has no child on it.
  if (page === "therapist") return <GrownUpGate key="t"><Therapist open={arg} /></GrownUpGate>;
  if (page === "study") return <GrownUpGate key="s"><Study /></GrownUpGate>;
  if (!app.child || !app.permissions) return <Setup />;
  if (page === "new") return <GrownUpGate key="n"><Setup another /></GrownUpGate>;
  if (kids.length > 1 && (page === "who" || (page === "home" && asking))) return <Who done={() => setAsking(false)} />;
  // New families start with the speech check, unless a therapist has already chosen the sounds.
  if (page === "check" || (!app.checks.length && !app.skippedCheck)) return <Check key={app.checks.length} />;
  switch (page) {
    case "warmup": return <WarmUp />;
    case "practice": return <Practice key={arg} start={arg} />;
    case "guess": return <Guess key={arg} start={arg} />;
    case "tree": return <TreePage />;
    case "talk": return <Talk />;
    case "mytalk": return <MyTalk />;
    case "family": return <GrownUpGate key="f"><Family /></GrownUpGate>;
    default: return <Home />;
  }
}
