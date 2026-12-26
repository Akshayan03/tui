import type { ReactNode } from "react";

export const Stats = ({ children }: { children: ReactNode }) => <dl className="stats">{children}</dl>;
export const Stat = ({ value, label, note }: { value: string; label: string; note?: string }) => (
  <div className="stat"><dt>{label}</dt><dd><strong>{value}</strong>{note && <small>{note}</small>}</dd></div>
);
