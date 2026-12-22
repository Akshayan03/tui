import { env, pipeline, Tensor, type AutomaticSpeechRecognitionPipeline } from "@huggingface/transformers";
import asyncifyMjs from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url";
import asyncifyWasm from "onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url";
import plainMjs from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import plainWasm from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import { evidence } from "./choose";

// Everything comes from our own address: the model (see vite.config.ts) and the code that runs it.
// Left alone, the library would fetch both from other companies. Recordings never leave this worker.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = "/models/";
env.useWasmCache = false;
const wasm = env.backends.onnx.wasm!;
// The library has already worked out which of the two builds this browser needs.
wasm.wasmPaths = JSON.stringify(wasm.wasmPaths).includes("asyncify") ? { mjs: asyncifyMjs, wasm: asyncifyWasm } : { mjs: plainMjs, wasm: plainWasm };

let model: Promise<AutomaticSpeechRecognitionPipeline> | null = null;
const load = () =>
  (model ??= pipeline("automatic-speech-recognition", "onnx-community/whisper-tiny.en", { dtype: "q8", device: "wasm" }));

self.onmessage = async (e: MessageEvent<{ id: number; audio?: Float32Array; clear?: string; others?: string[] }>) => {
  const { id, audio, clear, others } = e.data;
  try {
    const run = await load();
    if (!audio) return self.postMessage({ id, text: "" });
    if (clear && others) {
      const { model: whisper, processor, tokenizer } = run;
      return self.postMessage({ id, weights: await evidence({ model: whisper, processor, tokenizer, Tensor }, audio, clear, others) });
    }
    const out = await run(audio);
    self.postMessage({ id, text: (Array.isArray(out) ? out[0].text : out.text).trim() });
  } catch (error) {
    model = null;
    self.postMessage({ id, error: error instanceof Error ? error.message : "failed" });
  }
};
