import type { NextFunction, Request, Response } from "express";
import { existsSync } from "node:fs";
import { extname, normalize, resolve, sep } from "node:path";

const KINDS: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".wasm": "application/wasm",
};

/** Sends the small copy the build made of a file, when there is one and the browser can open it. */
export const packed = (dist: string) => (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  let path: string;
  try {
    path = normalize(decodeURIComponent(req.path));
  } catch {
    return next();
  }
  const file = resolve(dist, `.${path === sep ? "/index.html" : path}`);
  const kind = KINDS[extname(file)];
  if (!kind || !file.startsWith(dist + sep)) return next();
  // Caches must not hand a packed copy to a browser that can't open it.
  res.vary("Accept-Encoding");
  const how = ([["br", ".br"], ["gzip", ".gz"]] as const).find(([name, end]) => req.acceptsEncodings(name) && existsSync(file + end));
  if (!how) return next();
  res.set({ "Content-Encoding": how[0], "Content-Type": kind, "Cache-Control": path.startsWith("/assets/") ? "public, max-age=31536000, immutable" : "public, max-age=0" });
  res.sendFile(file + how[1], { cacheControl: false });
};
