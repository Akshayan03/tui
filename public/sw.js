/**
 * Lets practice work with no internet. Keeps the app and its listening model on the device after the first visit.
 * It never sees or keeps anything a child says: recordings don't travel over the network, and /api is left alone.
 */
const APP = "tui-app-v1";
const MODEL = "tui-model-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== APP && name !== MODEL) await caches.delete(name);
  await self.clients.claim();
  // The first visit loaded these before this file was in charge.
  const cache = await caches.open(APP);
  await cache.add("/").catch(() => {});
  await keepApp();
})()));

/** Keeps every page of this version, including ones nobody has opened yet, and drops the last version's. */
async function keepApp() {
  const cache = await caches.open(APP);
  const page = await (await cache.match("/"))?.text() ?? "";
  const list = await fetch("/app-files.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
  const files = [...new Set([...[...page.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => m[1]), ...list])];
  const kept = await Promise.all(files.map(async (f) => (await cache.match(f)) ? true : cache.add(f).then(() => true, () => false)));
  // Only once the new version is safely here. Fonts and the listening engine keep their names between versions.
  if (!list.length || kept.includes(false)) return;
  for (const r of await cache.keys()) {
    const { pathname } = new URL(r.url);
    if (/^\/assets\/.+\.(js|css)$/.test(pathname) && !pathname.includes("transcribe.worker") && !files.includes(pathname)) await cache.delete(r);
  }
}

/** Built files have their contents in their name, so a kept copy is never out of date. */
async function keptFirst(request, name) {
  const cache = await caches.open(name);
  const kept = await cache.match(request);
  if (kept) return kept;
  const fresh = await fetch(request);
  if (fresh.ok && fresh.status === 200) await cache.put(request, fresh.clone());
  return fresh;
}

/** Long enough for a slow connection, short enough that a child isn't left looking at nothing. */
const PATIENCE = 3000;
async function freshFirst(request, event) {
  const cache = await caches.open(APP);
  const page = request.mode === "navigate";
  const key = page ? "/" : request;
  const kept = await cache.match(key);
  const before = page && kept ? await kept.clone().text() : null;
  const fresh = fetch(request).then(async (r) => {
    if (r.ok) {
      await cache.put(key, r.clone());
      if (before !== null && before !== (await r.clone().text())) event.waitUntil(keepApp());
    }
    return r;
  });
  if (!kept) return fresh;
  event.waitUntil(fresh.catch(() => {}));
  // Wifi that is connected but going nowhere never fails. It just hangs.
  const late = new Promise((r) => setTimeout(r, PATIENCE, kept));
  return Promise.race([fresh.catch(() => kept), late]);
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api")) return;
  if (url.pathname.startsWith("/models/")) return e.respondWith(keptFirst(e.request, MODEL));
  if (url.pathname.startsWith("/assets/")) return e.respondWith(keptFirst(e.request, APP));
  e.respondWith(freshFirst(e.request, e));
});
