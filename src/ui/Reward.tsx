import { useApp } from "../logic/store";
import { newVisitor } from "../logic/tree";
import { NextVisitor, Tree } from "./Tree";

/** Shown when something is finished. It celebrates doing it, never how well it went. */
export function Reward({ before }: { before: number }) {
  const { flowers } = useApp().tree;
  const visitor = newVisitor(before, flowers);
  return (
    <div className="reward">
      <Tree flowers={flowers} fresh={flowers > before} happy />
      {visitor ? (
        <p className="visitor" role="status"><span className="visitor-face" aria-hidden="true">{visitor.emoji}</span><span><strong>{visitor.name} came to visit!</strong><br />{visitor.fact}</span></p>
      ) : flowers > before ? <NextVisitor flowers={flowers} /> : <p>Your tree is resting until tomorrow.</p>}
    </div>
  );
}
