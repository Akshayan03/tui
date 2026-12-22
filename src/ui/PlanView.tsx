import { findPatterns, PATTERNS, type CheckResult } from "../logic/check";
import { NEEDS } from "../logic/needs";
import { firstStep } from "../logic/sounds";
import { SCENARIOS } from "../logic/scenarios";
import { LEVEL_NAMES, SOUND_LABEL } from "../logic/types";
import { WrittenBy } from "./bits";

const day = (t: number) => new Date(t).toLocaleDateString(undefined, { month: "long", day: "numeric" });

/** The same plan for a parent and a therapist, so both see the same reasons. */
export function PlanView({ result }: { result: CheckResult }) {
  const { plan, text } = result;
  const once = findPatterns(result.words).filter((f) => f.status === "once" && !plan.focus.some((x) => x.sound === PATTERNS[f.pattern].sound) && !plan.dialect.includes(f.pattern));
  return (
    <div className="plan">
      {plan.refer.length > 0 && (
        <section className="notice">
          <h2>See a professional first</h2>
          <ul>{plan.refer.map((r) => <li key={r}>{r}</li>)}</ul>
        </section>
      )}
      {result.therapistOk && <p><span className="tag">Approved by the therapist</span></p>}
      <section className="summary"><p>{text.overview}</p><div className="row"><WrittenBy source={text.source} /></div></section>
      {plan.focus.length > 0 && (
        <section>
          <h2>Sounds to practice, three days a week</h2>
          {plan.focus.map((f) => (
            <article key={f.sound} className="sound-row">
              <span className={SOUND_LABEL[f.sound].length > 3 ? "letter wide" : "letter"}>{SOUND_LABEL[f.sound]}</span>
              <div><strong>Start at {(f.level ? LEVEL_NAMES[f.level] : firstStep(f.sound)).toLowerCase()} level</strong><p>{f.why}</p></div>
            </article>
          ))}
        </section>
      )}
      <section>
        <h2>Talk Time to try</h2>
        <p>{plan.scenes.map((id) => SCENARIOS.find((s) => s.id === id)?.title).join(", ")}.</p>
      </section>
      {plan.needs.length > 0 && (
        <section>
          <h2>Beyond single sounds</h2>
          <ul>{plan.needs.map((n) => <li key={n}><strong>{NEEDS[n].name}</strong> (a professional might call it {NEEDS[n].called}). {NEEDS[n].tui}</li>)}</ul>
        </section>
      )}
      <section><h2>At home</h2><ul>{text.home.map((h) => <li key={h}>{h}</li>)}</ul></section>
      {(plan.later.length > 0 || once.length > 0 || plan.dialect.length > 0) && (
        <section>
          <h2>Not now</h2>
          <ul>
            {plan.later.map((l) => <li key={l.sound}><strong>{SOUND_LABEL[l.sound]}:</strong> {l.why}</li>)}
            {once.map((f) => <li key={f.pattern}>{PATTERNS[f.pattern].plain}, heard once ({f.words[0]}). One word can be a slip.</li>)}
            {plan.dialect.map((p) => <li key={p}>{PATTERNS[p].plain}. This is a normal part of some languages and dialects, so Tui doesn't count it as an error.</li>)}
          </ul>
        </section>
      )}
      {plan.unheard > 0 && <p className="muted">Nobody could judge {plan.unheard} of the {Object.keys(PATTERNS).length} patterns today, because those sentences were skipped or hard to hear.</p>}
      <p className="muted">Do the check again around {day(plan.recheck)}. This is a starting point for practice, not a diagnosis. Only a speech-language pathologist can diagnose.</p>
    </div>
  );
}
