import { useState } from "react";
import type { DayPoint } from "../logic/chain";
import { LEVEL_NAMES } from "../logic/types";

const W = 640;
const H = 220;
const PAD = { left: 40, right: 48, top: 30, bottom: 28 };
const short = (t: number) => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });

/**
 * Accuracy per practice day. One series, so no legend; the numbers are also in a table.
 * Level changes are marked because a dip right after moving up is expected, not a setback.
 */
export function Trend({ points, title }: { points: DayPoint[]; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  if (points.length < 2) return <p className="muted">A trend appears after two days with at least eight decided tries.</p>;
  const from = points[0].day;
  const to = points[points.length - 1].day;
  const x = (d: number) => PAD.left + ((d - from) / (to - from)) * (W - PAD.left - PAD.right);
  const y = (p: number) => PAD.top + (1 - p / 100) * (H - PAD.top - PAD.bottom);
  const last = points[points.length - 1];
  const steps = points.filter((p, i) => i === 0 || p.level !== points[i - 1].level);
  const h = hover === null ? null : points[hover];
  return (
    <figure className="trend">
      <figcaption>{title}</figcaption>
      <svg
        viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. From ${points[0].percent}% to ${last.percent}%.`}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const at = ((e.clientX - box.left) / box.width) * W;
          setHover(points.reduce((b, p, i) => (Math.abs(x(p.day) - at) < Math.abs(x(points[b].day) - at) ? i : b), 0));
        }}
      >
        {[0, 50, 100].map((p) => (
          <g key={p}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(p)} y2={y(p)} className="grid" />
            <text x={PAD.left - 8} y={y(p) + 4} textAnchor="end">{p}%</text>
          </g>
        ))}
        {steps.map((p, i) => (
          <g key={p.day}>
            {i > 0 && <line x1={x(p.day)} x2={x(p.day)} y1={PAD.top - 8} y2={H - PAD.bottom} className="step" />}
            {(i === steps.length - 1 || x(steps[i + 1].day) - x(p.day) > 62) && <text x={x(p.day) + (i > 0 ? 5 : 0)} y={14}>{LEVEL_NAMES[p.level]}</text>}
          </g>
        ))}
        {h && <line x1={x(h.day)} x2={x(h.day)} y1={PAD.top} y2={H - PAD.bottom} className="cross" />}
        <polyline points={points.map((p) => `${x(p.day)},${y(p.percent)}`).join(" ")} />
        {points.map((p, i) => <circle key={p.day} cx={x(p.day)} cy={y(p.percent)} r={i === hover ? 6 : 4.5} />)}
        <text x={x(last.day) + 10} y={y(last.percent) + 4} className="strong">{last.percent}%</text>
        <text x={x(from)} y={H - 8}>{short(from)}</text>
        <text x={x(to)} y={H - 8} textAnchor="end">{short(to)}</text>
      </svg>
      {h && (
        <div className="tip" style={{ left: `${(x(h.day) / W) * 100}%` }}>
          <strong>{h.percent}%</strong> {short(h.day)}, {LEVEL_NAMES[h.level].toLowerCase()} level, {h.decided} tries
        </div>
      )}
      <details>
        <summary>Show as table</summary>
        <table>
          <thead><tr><th>Day</th><th>Level</th><th>On target</th><th>Tries</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.day}><td>{short(p.day)}</td><td>{LEVEL_NAMES[p.level]}</td><td>{p.percent}%</td><td>{p.decided}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
