import { useEffect, useState } from "react";
import { hush, speak } from "../audio/voice";
import { useApp } from "../logic/store";
import { PER_TREE, TREES, treeAt, visitorsFor, week } from "../logic/tree";
import { Back } from "../ui/bits";
import { NextVisitor, Tree } from "../ui/Tree";
import { Week } from "../ui/Week";

export function TreePage() {
  const app = useApp();
  const { flowers } = app.tree;
  const now = treeAt(flowers);
  const [at, setAt] = useState(now.n);
  useEffect(() => hush, []);
  // An older tree is a full one, seen as it was when its last flower opened.
  const shown = at === now.n ? flowers : (at + 1) * PER_TREE;
  const tree = TREES[at % TREES.length];
  const met = visitorsFor(flowers).length;
  const first = TREES.slice(0, at % TREES.length).reduce((n, t) => n + t.visitors.length, 0);
  return (
    <main className="kid">
      <Back />
      <h1>{now.n > 0 ? "Your garden" : "Your tree"}</h1>
      <Tree flowers={shown} happy />
      {now.n > 0 && (
        <div className="garden" role="group" aria-label="Your trees">
          {Array.from({ length: now.n + 1 }, (_, i) => (
            <button key={i} className="garden-tree" aria-pressed={i === at} aria-label={`${TREES[i % TREES.length].name}${i < now.n ? ", full" : ", growing"}`} onClick={() => setAt(i)}>
              <Tree flowers={i < now.n ? (i + 1) * PER_TREE : flowers} bird={false} />
            </button>
          ))}
        </div>
      )}
      <div className="row tree-count"><strong>{flowers} {flowers === 1 ? "flower" : "flowers"}</strong>{at === now.n && <NextVisitor flowers={flowers} />}</div>
      <Week days={week(app, Date.now())} />
      <p>Flowers stay forever, even if you take a break.</p>
      <h2>Visitors</h2>
      <ul className="visitors">
        {tree.visitors.map((v, i) => {
          const known = first + i < met;
          return (
            <li key={v.name} className={known ? "" : "not-yet"}>
              <span aria-hidden="true">{known ? v.emoji : "?"}</span>
              {known ? <><button className="visitor-name" aria-label={`Hear about the ${v.name.toLowerCase()}`} onClick={() => void speak(`${v.name}. ${v.fact}`, { rate: 0.95 })}>{v.name}</button><small>{v.fact}</small></> : <span className="sr">Not met yet</span>}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
