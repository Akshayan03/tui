/** Fetches the listening model once, onto the developer's machine, so our own server can hand it to families. */
import { existsSync } from "node:fs";
import { join } from "node:path";
import { env, pipeline } from "@huggingface/transformers";
import { MODEL_FILES, MODEL_ID, MODEL_SOURCE } from "./model-files";

if (MODEL_FILES.every((f) => existsSync(join(MODEL_SOURCE, f)))) console.log("Listening model: ready.");
else {
  console.log("Listening model: fetching about 42 MB from Hugging Face, once.");
  env.cacheDir = join(MODEL_SOURCE, "../..");
  await pipeline("automatic-speech-recognition", MODEL_ID, { dtype: "q8" });
}
