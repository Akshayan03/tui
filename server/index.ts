import express from "express";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import type { z } from "zod";
import { PackRequest, PlanRequest, Stats, TalkRequest } from "../src/logic/api";
import { packed } from "./packed";
import { aiStatus, parentSummary, planText, practicePack, report, sessionNote, talk } from "./ai";

const app = express();
app.disable("x-powered-by");
// The browser itself refuses to contact any other company, whatever a library tries to do.
app.use((_req, res, next) => {
  res.set({
    "Content-Security-Policy": "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    "Permissions-Policy": "microphone=(self), camera=(), geolocation=()",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  });
  next();
});
app.use(express.json({ limit: "24kb" }));

// Simple per-address limit so a stuck page cannot run up a bill. Replace with a shared store in production.
const hits = new Map<string, number[]>();
app.use("/api", (req, res, next) => {
  const key = req.ip ?? "?";
  const recent = (hits.get(key) ?? []).filter((t) => t > Date.now() - 60_000);
  if (recent.length >= 40) return void res.status(429).json({ error: "Too many requests. Try again in a minute." });
  hits.set(key, [...recent, Date.now()]);
  // Addresses are personal information, so forget them once the minute is up.
  setTimeout(() => (hits.get(key)?.at(-1) ?? 0) <= Date.now() - 60_000 && hits.delete(key), 61_000).unref();
  next();
});

function route<T>(path: string, schema: z.ZodType<T>, handler: (body: T) => Promise<unknown>) {
  app.post(path, async (req, res) => {
    // Unknown fields are stripped here, so a name or recording can never be passed on by accident.
    const body = schema.safeParse(req.body);
    if (!body.success) return void res.status(400).json({ error: "The request was not in the expected format." });
    try {
      res.json(await handler(body.data));
    } catch (error) {
      report(path, error);
      res.status(503).json({ error: "The AI writer is not available right now." });
    }
  });
}

/** The app asks once, so it never offers AI that isn't there or sends a child's words for nothing. */
app.get("/api/status", (_req, res) => void res.json(aiStatus()));

route("/api/pack", PackRequest, practicePack);
route("/api/talk", TalkRequest, talk);
route("/api/plan", PlanRequest, planText);
route("/api/summary", Stats, parentSummary);
route("/api/note", Stats, sessionNote);

// In development the page comes from Vite, which expects this server on 8787 whatever PORT says.
const dev = process.argv.includes("--dev");
const dist = resolve(import.meta.dirname, "../dist");
if (!dev && existsSync(dist)) {
  app.use(packed(dist));
  app.use("/assets", express.static(resolve(dist, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(dist));
  app.use((_req, res) => res.sendFile(resolve(dist, "index.html")));
}

const port = dev ? 8787 : Number(process.env.PORT ?? 8787);
const host = process.env.HOST ?? "127.0.0.1";
app.listen(port, host, () => console.log(`Tui server on http://${host}:${port} (AI: ${aiStatus().ai ? process.env.TUI_AI : "off"})`));
