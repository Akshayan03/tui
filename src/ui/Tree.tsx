import { PER_VISITOR, treeAt, type Bloom } from "../logic/tree";
import { Tui } from "./Tui";

type P = [number, number];
/** Branches as curves: start, two pulls, end. Tūī feed on the yellow flowers of the kōwhai tree. */
const BRANCHES: [P, P, P, P][] = [
  [[640, 60], [480, 30], [330, 96], [20, 78]],
  [[520, 53], [470, 90], [420, 120], [350, 128]],
  [[250, 73], [200, 100], [150, 124], [84, 122]],
  [[560, 52], [540, 100], [560, 130], [590, 158]],
];
const at = ([a, b, c, d]: [P, P, P, P], t: number): P => {
  const u = 1 - t;
  const mix = (i: 0 | 1) => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
  return [mix(0), mix(1)];
};
/** Where flowers open, spread out so the first few already look like a tree in bloom. */
const SPOTS: P[] = (() => {
  const all = [
    ...Array.from({ length: 24 }, (_, i) => at(BRANCHES[0], 0.05 + i * 0.04)),
    ...Array.from({ length: 11 }, (_, i) => at(BRANCHES[1], 0.2 + i * 0.08)),
    ...Array.from({ length: 11 }, (_, i) => at(BRANCHES[2], 0.2 + i * 0.08)),
    ...Array.from({ length: 8 }, (_, i) => at(BRANCHES[3], 0.2 + i * 0.11)),
  ].filter(([x]) => x < 262 || x > 345);
  // 31 shares no factor with the 50 spots, so every one is used once. It is also close to the golden ratio of them, which
  // puts each new flower in the widest gap.
  return all.map((_, i) => all[(i * 31 + 5) % all.length]);
})();
export const FULL = SPOTS.length;

/** Real trees, in the colors children know them by. All hang from where the branch is, at 0,0. */
const PETALS: Record<Bloom, React.ReactNode> = {
  kowhai: <>
    <path d="M0 0v7" stroke="var(--branch)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M-5 7c-5 8-5 15-2 20 3-2 4-4 5-7 1 5 1 7 3 9 3-3 3-6 3-9 1 3 2 5 5 6 2-6 0-13-4-19Z" fill="var(--sun)" />
    <path d="M-6 9c2-5 10-5 12 0-3 2-9 2-12 0Z" fill="var(--leaf)" />
  </>,
  // A puff of red threads with gold tips.
  pohutukawa: <>
    <path d="M0 17V3M0 17-9 5M0 17 9 5M0 17-13 13M0 17 13 13M0 17-5 3M0 17 5 3M0 17-12 21M0 17 12 21" stroke="#d3263f" strokeWidth="2.6" strokeLinecap="round" />
    <g fill="var(--sun)"><circle cy="3" r="1.7" /><circle cx="-9" cy="5" r="1.7" /><circle cx="9" cy="5" r="1.7" /><circle cx="-13" cy="13" r="1.7" /><circle cx="13" cy="13" r="1.7" /></g>
    <path d="M-7 19c3 5 11 5 14 0-3-4-11-4-14 0Z" fill="var(--leaf)" />
  </>,
  jacaranda: <>
    <path d="M0 0v6" stroke="var(--branch)" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M-3.500 6h7c0 7 2 10 6.500 14-2 4-5 5-6 3-1 3.500-7 3.500-8 0-1 2-4 1-6-3 4.500-4 6.500-7 6.500-14Z" fill="#8a63d2" />
    <path d="M-3 21c1.500-2 4.500-2 6 0-1.500 1.500-4.500 1.500-6 0Z" fill="#e3d6fa" />
  </>,
  cherry: <>
    <path d="M0 0v6" stroke="var(--branch)" strokeWidth="2" strokeLinecap="round" />
    <g fill="#ff9dbd">{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="0" cy="8.500" rx="4.800" ry="6" transform={`rotate(${a} 0 15)`} />)}</g>
    <circle cy="15" r="2.800" fill="#d6456f" />
  </>,
};

const Flower = ({ x, y, tilt, fresh, bloom }: { x: number; y: number; tilt: number; fresh: boolean; bloom: Bloom }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}><g className={fresh ? "flower fresh" : "flower"}>{PETALS[bloom]}</g></g>
);

/** The tree growing now, with every flower a child has opened on it. `fresh` animates the newest one. */
export function Tree({ flowers, fresh = false, happy = false, bird = true }: { flowers: number; fresh?: boolean; happy?: boolean; bird?: boolean }) {
  const now = treeAt(flowers);
  const shown = SPOTS.slice(0, now.flowers);
  const guests = now.guests.slice(-4);
  return (
    <div className="tree" role="img" aria-label={`${now.tree.name} with ${now.flowers} ${now.flowers === 1 ? "flower" : "flowers"}`}>
      <svg viewBox="0 0 640 210" aria-hidden="true">
        {BRANCHES.map(([a, b, c, d], i) => (
          <path key={i} d={`M${a}C${b} ${c} ${d}`} fill="none" stroke="var(--branch)" strokeWidth={i ? 7 : 13} strokeLinecap="round" />
        ))}
        {BRANCHES.flatMap((b, n) => Array.from({ length: n ? 5 : 13 }, (_, i) => {
          const [x, y] = at(b, 0.08 + i * (n ? 0.21 : 0.075));
          return <ellipse key={`${n}-${i}`} cx={x + (i % 2 ? 6 : -6)} cy={y - 12} rx="5" ry="10" transform={`rotate(${i % 2 ? 32 : -32} ${x} ${y})`} fill={i % 3 ? "var(--leaf-soft)" : "var(--leaf)"} />;
        }))}
        {shown.map(([x, y], i) => <Flower key={i} x={x} y={y + 3} tilt={((i * 37) % 26) - 13} fresh={fresh && i === shown.length - 1} bloom={now.tree.bloom} />)}
        {guests.map((g, i) => {
          const [x, y] = [[196, 62], [440, 40], [110, 60], [520, 34]][i];
          return <text key={g.name} x={x} y={y + 9} fontSize="30" textAnchor="middle">{g.emoji}</text>;
        })}
      </svg>
      {bird && <div className="tree-bird"><Tui mood={happy ? "happy" : "calm"} size={110} /></div>}
    </div>
  );
}

/** How close the next visitor is. */
export function NextVisitor({ flowers }: { flowers: number }) {
  const have = flowers % PER_VISITOR;
  return (
    <span className="next-visitor" role="img" aria-label={`${PER_VISITOR - have} more ${PER_VISITOR - have === 1 ? "flower" : "flowers"} until a new visitor`}>
      {Array.from({ length: PER_VISITOR }, (_, i) => <span key={i} className={i < have ? "on" : ""} />)}
    </span>
  );
}
