import { useEffect } from "react";
import { tell } from "../audio/tell";
import { useApp } from "../logic/store";
import { isBack, newVisitor, treeAt } from "../logic/tree";
import { NextVisitor, Tree } from "./Tree";

/** Shown when something is finished. It celebrates doing it, never how well it went. */
export function Reward({ before, say }: { before: number; say: string }) {
  const { flowers } = useApp().tree;
  const visitor = newVisitor(before, flowers);
  const news = visitor && `${visitor.name} ${isBack(flowers) ? "came back" : "came to visit"}!`;
  useEffect(() => tell(visitor ? `${say} ${news} ${visitor.fact}` : say, visitor ? "visitor" : flowers > before ? "flower" : undefined), []);
  return (
    <div className="reward">
      <Tree flowers={flowers} fresh={flowers > before} happy />
      {visitor ? (
        <p className="visitor" role="status"><span className="visitor-face" aria-hidden="true">{visitor.emoji}</span><span><strong>{news}</strong><br />{visitor.fact}</span></p>
      ) : flowers > before && treeAt(flowers).flowers === 1 && flowers > 1 ? (
        <p className="visitor" role="status"><span className="visitor-face" aria-hidden="true">🌱</span><span><strong>A new tree!</strong><br />Your full one is safe in the garden.</span></p>
      ) : flowers > before ? <NextVisitor flowers={flowers} /> : <p>Your tree is resting until tomorrow.</p>}
    </div>
  );
}
