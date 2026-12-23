import { useSyncExternalStore } from "react";
import type { Homework, Report } from "./share";
import { statsFrom } from "./share";
import type { CaseRow } from "./sample";
import { LEVEL_NAMES, SOUND_LABEL, type Level, type NoteRecord, type Sound } from "./types";

/** One child on a therapist's own device. Initials are enough: nothing here needs a full name. */
export interface Case {
  id: string;
  label: string;
  age: number;
  addedAt: number;
  homework: Homework | null;
  /** Newest last. */
  reports: Report[];
  notes?: NoteRecord[];
  sample?: true;
}

// Kept apart from the family's data, so deleting one never touches the other.
const KEY = "tui-caseload-v1";
/** A report per week for a school year. */
const KEEP = 40;

function read(): Case[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) ?? "null") as { version: 1; cases: Case[] } | null;
    return parsed?.version === 1 && Array.isArray(parsed.cases) ? parsed.cases : [];
  } catch {
    return [];
  }
}

let cases = read();
const listeners = new Set<() => void>();
export const getCases = () => cases;

function set(next: Case[]) {
  cases = next;
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, cases }));
  } catch {
    // Storage full or blocked. The list still works for this visit.
  }
  listeners.forEach((f) => f());
}

export const useCases = () => useSyncExternalStore((f) => (listeners.add(f), () => void listeners.delete(f)), getCases);
export const addCase = (c: Case) => set([...cases, c]);
export const updateCase = (id: string, change: Partial<Case>) => set(cases.map((c) => (c.id === id ? { ...c, ...change } : c)));
export const removeCase = (id: string) => set(cases.filter((c) => c.id !== id));
/** Demo rows live beside real ones only until the demo ends. */
export const setSampleCases = (rows: Case[]) => set([...cases.filter((c) => !c.sample), ...rows]);

/** Files a report under its child. Opening the same link twice changes nothing. Returns false if it belongs to nobody here. */
export function fileReport(r: Report): boolean {
  const c = cases.find((x) => x.id === r.id);
  if (!c) return false;
  const reports = [...c.reports.filter((x) => x.t !== r.t), r].sort((a, b) => a.t - b.t).slice(-KEEP);
  updateCase(c.id, { reports });
  return true;
}

const DAY = 86_400_000;

/** A case as a caseload row. Until a report comes back, it shows what was assigned. */
export function rowFor(c: Case, now: number): CaseRow {
  const last = c.reports.at(-1);
  const stats = last ? statsFrom(last, c.age, LEVEL_NAMES) : {
    age: c.age, days: 0, minutes: 0, talks: 0, engineAgreement: { same: 0, total: 0 },
    sounds: (c.homework?.sounds ?? []).map((x) => ({ sound: x.s, level: LEVEL_NAMES[x.l], weekTries: 0, tries: 0, decided: 0, percent: null, previousPercent: null, selfAgreement: null })),
  };
  // A quiet week in a fresh report and no report at all both mean the same thing to a therapist: go and ask.
  const practiced = last && (last.days > 0 || last.sounds.some((s) => s.w > 0));
  return { id: c.id, name: c.label, age: c.age, sample: c.sample === true, daysSince: last ? Math.floor((now - last.t) / DAY) + (practiced ? 0 : 7) : null, stats };
}

export interface Suggestion { sound: Sound; level: Level; why: string }

/** A starting point for next week's homework. Rules only, and the therapist changes anything they like. */
export function suggestNext(c: Case): Suggestion[] {
  const last = c.reports.at(-1);
  if (!last) return (c.homework?.sounds ?? []).map((x) => ({ sound: x.s, level: x.l, why: "Same as last time. No report yet." }));
  return last.sounds.map((x) => {
    const name = LEVEL_NAMES[x.l].toLowerCase();
    if (x.p === null) return { sound: x.s, level: x.l, why: `Too few tries with ${SOUND_LABEL[x.s]} at this level to judge.` };
    if (x.p >= 80 && x.l < 4) return { sound: x.s, level: (x.l + 1) as Level, why: `${x.p}% at ${name} level, so try the next one.` };
    if (x.p < 40 && x.l > 0) return { sound: x.s, level: (x.l - 1) as Level, why: `${x.p}% at ${name} level, so step back and rebuild.` };
    return { sound: x.s, level: x.l, why: `${x.p}% at ${name} level. Stay a bit longer.` };
  });
}
