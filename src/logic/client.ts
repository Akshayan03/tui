import { useSyncExternalStore } from "react";
import type { PackReply, PackRequest, PlanReply, Stats, TalkReply, TalkRequest, TextReply } from "./api";
import { builtInPlanText, planFacts, type CheckResult } from "./check";
import { withoutDetails } from "./redact";
import { concernIn, scriptedReply } from "./scenarios";
import { getState } from "./store";
import type { Child } from "./types";
import { builtInNote, builtInSummary } from "./summaries";

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(50_000),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "The server did not answer.");
  return (await res.json()) as T;
}

const clean = (text: string) => withoutDetails(text, getState().child?.nickname ?? "");

/** Whether this server has any AI to offer. False until it says so, and false when there is no server at all. */
let ready = false;
const watchers = new Set<() => void>();
export const setAiReady = (v: boolean) => { ready = v; watchers.forEach((f) => f()); };
export const useAiReady = () => useSyncExternalStore((f) => (watchers.add(f), () => void watchers.delete(f)), () => ready);
export const askAiStatus = () =>
  fetch("/api/status", { signal: AbortSignal.timeout(5000) }).then((r) => r.json()).then((x) => setAiReady(x?.ai === true)).catch(() => setAiReady(false));

/** Nothing is sent unless a parent has turned on that use of AI and there is one. One yes never covers the other. */
const allowed = (use: "aiTalk" | "aiWriting") => ready && getState().permissions?.[use] === true;

export async function nextLine(req: TalkRequest): Promise<TalkReply> {
  // Something worrying is handled here and never sent anywhere.
  const last = req.turns.filter((t) => t.who === "child").at(-1);
  if (!allowed("aiTalk") || (last && concernIn(last.text))) return scriptedReply(req);
  const turns = req.turns.map((t) => (t.who === "child" ? { ...t, text: clean(t.text) } : t));
  return post<TalkReply>("/api/talk", { ...req, turns }).catch(() => scriptedReply(req));
}

export async function getSummary(stats: Stats): Promise<TextReply> {
  const local: TextReply = { text: builtInSummary(stats), source: "built-in" };
  return allowed("aiWriting") ? post<TextReply>("/api/summary", stats).catch(() => local) : local;
}

export async function getNote(stats: Stats): Promise<TextReply> {
  const local: TextReply = { text: builtInNote(stats), source: "built-in" };
  return allowed("aiWriting") ? post<TextReply>("/api/note", stats).catch(() => local) : local;
}

export async function getPlanText(child: Child, result: Pick<CheckResult, "words" | "talk" | "plan">): Promise<PlanReply> {
  const local: PlanReply = { ...builtInPlanText(child, result.plan), source: "built-in" };
  return allowed("aiWriting") ? post<PlanReply>("/api/plan", planFacts({ ...child, interests: clean(child.interests) }, result)).catch(() => local) : local;
}

/** Has no built-in version, so errors reach the therapist. */
export const getPack = (req: PackRequest): Promise<PackReply> =>
  allowed("aiWriting") ? post<PackReply>("/api/pack", { ...req, interests: clean(req.interests) }) : Promise.reject(new Error(ready ? "AI writing is off for this family. A parent can turn it on in the Family page." : "This version of Tui has no AI. Add your own words in the homework instead."));
