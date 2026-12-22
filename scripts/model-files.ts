import { resolve } from "node:path";

export const MODEL_ID = "onnx-community/whisper-tiny.en";
export const MODEL_SOURCE = resolve(import.meta.dirname, "../node_modules/@huggingface/transformers/.cache", MODEL_ID);
export const MODEL_FILES = [
  "config.json", "generation_config.json", "preprocessor_config.json", "tokenizer.json", "tokenizer_config.json",
  "onnx/encoder_model_quantized.onnx", "onnx/decoder_model_merged_quantized.onnx",
];
