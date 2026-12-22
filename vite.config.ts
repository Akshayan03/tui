import { copyFileSync, createReadStream, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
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

export default defineConfig({
  plugins: [react(), listeningModel()],
  server: { port: 5173, proxy: { "/api": "http://127.0.0.1:8787" } },
  worker: { format: "es" },
  optimizeDeps: { exclude: ["@huggingface/transformers"] },
});
