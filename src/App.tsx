import { Component, useEffect, useState, type ReactNode } from "react";
import { expireClips } from "./logic/clips";
import { prune, update, useApp } from "./logic/store";
import { Check } from "./screens/Check";
import { Family } from "./screens/Family";
import { Home } from "./screens/Home";
import { MyTalk } from "./screens/MyTalk";
import { Practice } from "./screens/Practice";
import { Privacy } from "./screens/Privacy";
import { Setup } from "./screens/Setup";
import { Talk } from "./screens/Talk";
import { Therapist } from "./screens/Therapist";
import { WarmUp } from "./screens/WarmUp";
import { go, GrownUpGate } from "./ui/bits";
import { Humkite } from "./ui/Humkite";

const view = () => location.hash.slice(1) || "home";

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
        <Humkite size={180} />
        <h1>Oops. That was Humkite's mistake, not yours.</h1>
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
      if (next !== "family" && next !== "therapist") sessionStorage.removeItem("grown-up");
      setAt(next);
    };
    addEventListener("hashchange", change);
    return () => removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    update((s) => prune(s, Date.now()));
    void expireClips(Date.now())
      .then((gone) => gone.length && update((s) => ({ trials: s.trials.map((t) => (gone.includes(t.id) ? { ...t, hasClip: false } : t)) })))
      .catch(() => {});
  }, []);

  if (at === "privacy") return <Privacy />;
  if (!app.child || !app.permissions) return <Setup />;
  // New families start with the speech check, unless a therapist has already chosen the sounds.
  if (at === "check" || (!app.checks.length && !app.skippedCheck)) return <Check key={app.checks.length} />;
  switch (at) {
    case "warmup": return <WarmUp />;
    case "practice": return <Practice />;
    case "talk": return <Talk />;
    case "mytalk": return <MyTalk />;
    case "family": return <GrownUpGate key="f"><Family /></GrownUpGate>;
    case "therapist": return <GrownUpGate key="t"><Therapist /></GrownUpGate>;
    default: return <Home />;
  }
}
