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
  const page = await (await cache.match("/"))?.text() ?? "";
  await Promise.all([...page.matchAll(/(?:src|href)="(\/[^"]+)"/g)].map((m) => cache.add(m[1]).catch(() => {})));
})()));

/** Built files have their contents in their name, so a kept copy is never out of date. */
async function keptFirst(request, name) {
  const cache = await caches.open(name);
  const kept = await cache.match(request);
  if (kept) return kept;
  const fresh = await fetch(request);
  if (fresh.ok && fresh.status === 200) await cache.put(request, fresh.clone());
  return fresh;
}

async function freshFirst(request) {
  const cache = await caches.open(APP);
  const key = request.mode === "navigate" ? "/" : request;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(key, fresh.clone());
    return fresh;
  } catch (error) {
    const kept = await cache.match(key);
    if (kept) return kept;
    throw error;
  }
}

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.startsWith("/api")) return;
  if (url.pathname.startsWith("/models/")) return e.respondWith(keptFirst(e.request, MODEL));
  if (url.pathname.startsWith("/assets/")) return e.respondWith(keptFirst(e.request, APP));
  e.respondWith(freshFirst(e.request));
});
