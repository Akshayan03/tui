import express from "express";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { request, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { brotliCompressSync, brotliDecompressSync, gunzipSync, gzipSync } from "node:zlib";
import { afterAll, beforeAll, expect, it } from "vitest";
import { packed } from "../server/packed";

const code = "console.log('tui');".repeat(200);
let dir = "", server: Server;
const get = (path: string, encoding: string) => new Promise<{ r: IncomingMessage; body: Buffer }>((done, fail) =>
  request({ port: (server.address() as AddressInfo).port, path, headers: { "accept-encoding": encoding } }, (r) => {
    const parts: Buffer[] = [];
    r.on("data", (d) => parts.push(d)).on("end", () => done({ r, body: Buffer.concat(parts) }));
  }).on("error", fail).end());

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "tui-"));
  const dist = join(dir, "dist");
  mkdirSync(join(dist, "assets"), { recursive: true });
  for (const f of ["assets/a.js", "index.html"]) {
    writeFileSync(join(dist, f), code);
    writeFileSync(join(dist, `${f}.br`), brotliCompressSync(code));
    writeFileSync(join(dist, `${f}.gz`), gzipSync(code));
  }
  writeFileSync(join(dir, "secret.json.br"), "no");
  writeFileSync(join(dist, "plain.json"), "{}");
  server = express().use(packed(dist)).use(express.static(dist)).listen(0);
  await new Promise((r) => server.once("listening", r));
});
afterAll(() => {
  server.close();
  rmSync(dir, { recursive: true, force: true });
});

it("sends the smallest copy a browser can open", async () => {
  const br = await get("/assets/a.js", "gzip, deflate, br");
  expect(br.r.headers).toMatchObject({ "content-encoding": "br", "content-type": "text/javascript; charset=utf-8", vary: "Accept-Encoding" });
  expect(br.r.headers["cache-control"]).toContain("immutable");
  expect(brotliDecompressSync(br.body).toString()).toBe(code);
  const gz = await get("/", "gzip");
  expect(gz.r.headers).toMatchObject({ "content-encoding": "gzip", "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=0" });
  expect(gunzipSync(gz.body).toString()).toBe(code);
});
it("falls back to the plain file, and never leaves its folder", async () => {
  const plain = await get("/assets/a.js", "identity");
  expect(plain.r.headers["content-encoding"]).toBeUndefined();
  expect(plain.body.toString()).toBe(code);
  expect((await get("/plain.json", "br")).body.toString()).toBe("{}");
  for (const path of ["/../secret.json", "/%2e%2e/secret.json", "/%2e%2e%2fsecret.json", "/%"]) expect((await get(path, "br")).body.toString()).not.toBe("no");
});
