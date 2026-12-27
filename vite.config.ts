import { copyFileSync, createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { brotliCompressSync, constants, gzipSync } from "node:zlib";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { MODEL_FILES, MODEL_ID, MODEL_SOURCE } from "./scripts/model-files.ts";

/** Serves the listening model from our own address, so a child's device never contacts another company. */
const listeningModel = (): Plugin => ({
  name: "listening-model",
  configureServer: (server) => void server.middlewares.use(`/models/${MODEL_ID}`, (req, res) => {
    const file = (req.url ?? "").split("?")[0].slice(1);
    if (!MODEL_FILES.includes(file) || !existsSync(join(MODEL_SOURCE, file))) return void res.writeHead(404).end();
    res.setHeader("content-type", file.endsWith(".json") ? "application/json" : "application/octet-stream");
    createReadStream(join(MODEL_SOURCE, file)).pipe(res);
  }),
  writeBundle(options) {
    for (const file of MODEL_FILES) {
      const to = join(options.dir!, "models", MODEL_ID, file);
      mkdirSync(dirname(to), { recursive: true });
      copyFileSync(join(MODEL_SOURCE, file), to);
    }
  },
});

/** The parts a visit needs. The listening engine is far bigger and comes only when a child does a speech check. */
const isApp = (f: string) => /\.(js|css)$/.test(f) && !f.startsWith("transcribe.worker");

/** Lists the app's files, so all of it works offline after one visit, and packs them small for the trip. */
const readyToSend = (): Plugin => ({
  name: "ready-to-send",
  apply: "build",
  enforce: "post",
  closeBundle() {
    const assets = "dist/assets";
    if (!existsSync(assets)) return;
    const files = readdirSync(assets).filter((f) => !/\.(br|gz)$/.test(f));
    writeFileSync("dist/app-files.json", JSON.stringify(files.filter(isApp).map((f) => `/assets/${f}`)));
    for (const path of [...files.map((f) => join(assets, f)), "dist/index.html", "dist/sw.js", "dist/app-files.json", "dist/manifest.webmanifest", "dist/icon.svg"]) {
      if (/\.woff2?$/.test(path) || !existsSync(path) || statSync(path).size < 1000) continue;
      const raw = readFileSync(path);
      // The last bit of squeezing takes a minute on the engine and saves little.
      const quality = raw.length > 2_000_000 ? 7 : 11;
      writeFileSync(`${path}.br`, brotliCompressSync(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: quality, [constants.BROTLI_PARAM_SIZE_HINT]: raw.length } }));
      writeFileSync(`${path}.gz`, gzipSync(raw, { level: 9 }));
    }
  },
});

export default defineConfig({
  plugins: [react(), listeningModel(), readyToSend()],
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:8787" } },
  worker: { format: "es" },
  optimizeDeps: { exclude: ["@huggingface/transformers"] },
});
