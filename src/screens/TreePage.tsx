import { useApp } from "../logic/store";
import { VISITORS, visitorsFor, week } from "../logic/tree";
import { Back } from "../ui/bits";
import { NextVisitor, Tree } from "../ui/Tree";
import { Week } from "../ui/Week";

export function TreePage() {
  const app = useApp();
  const { flowers } = app.tree;
  const met = visitorsFor(flowers);
  return (
    <main className="kid">
      <Back />
      <h1>Your tree</h1>
      <Tree flowers={flowers} happy />
      <div className="row tree-count"><strong>{flowers} {flowers === 1 ? "flower" : "flowers"}</strong><NextVisitor flowers={flowers} /></div>
      <Week days={week(app, Date.now())} />
      <p>Flowers stay forever, even if you take a break.</p>
      <h2>Visitors</h2>
      <ul className="visitors">
        {VISITORS.map((v, i) => (
          <li key={v.name} className={i < met.length ? "" : "not-yet"}>
            <span aria-hidden="true">{i < met.length ? v.emoji : "?"}</span>
            {i < met.length ? <><strong>{v.name}</strong><small>{v.fact}</small></> : <span className="sr">Not met yet</span>}
          </li>
        ))}
      </ul>
    </main>
  );
}
