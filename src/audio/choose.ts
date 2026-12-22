/**
 * Asks the speech model which of several spellings fits a recording best ("rabbit" or "wabbit").
 * Plain transcription is no use here: it writes down likely words, so it hides the very errors we
 * want. Subtracting how likely the model finds each spelling in silence removes that habit.
 */
type Any = any;
export interface Whisper { model: Any; processor: Any; tokenizer: Any; Tensor: Any }

const START = [50257, 50362]; // begin, no timestamps (English-only Whisper)
const END = 50256;
const priors = new Map<string, number>();


async function logProbs(w: Whisper, audio: Float32Array | null, texts: string[]): Promise<number[]> {
  const { input_features } = await w.processor(audio ?? Float32Array.from({ length: 32000 }, (_, i) => Math.sin(i * 12.9898) * 1e-4));
  // Read the audio once and reuse it for every spelling. Doing it per spelling is several times slower.
  const { encoder_outputs } = await w.model._prepare_encoder_decoder_kwargs_for_generation({ model_inputs: { input_features }, generation_config: { guidance_scale: null } });
  const out: number[] = [];
  for (const text of texts) {
    const ids = [...START, ...(w.tokenizer.encode(` ${text}`, { add_special_tokens: false }) as number[]), END];
    const input = new w.Tensor("int64", BigInt64Array.from(ids.map(BigInt)), [1, ids.length]);
    const res = await w.model({ encoder_outputs, decoder_input_ids: input });
    const size = res.logits.dims[2];
    const d = res.logits.data as Float32Array;
    let sum = 0;
    for (let i = START.length - 1; i < ids.length - 1; i++) {
      const row = d.subarray(i * size, (i + 1) * size);
      const top = row.reduce((a, b) => Math.max(a, b), -Infinity);
      sum += row[ids[i + 1]] - top - Math.log(row.reduce((z, x) => z + Math.exp(x - top), 0));
    }
    out.push(sum);
  }
  return out;
}

/** Evidence for each alternative against `clear`, in log units. Higher means the alternative fits better. */
export async function evidence(w: Whisper, audio: Float32Array, clear: string, others: string[]): Promise<number[]> {
  const all = [clear, ...others];
  const missing = all.filter((t) => !priors.has(t));
  if (missing.length) (await logProbs(w, null, missing)).forEach((p, i) => priors.set(missing[i], p));
  const heard = await logProbs(w, audio, all);
  const score = heard.map((p, i) => p - priors.get(all[i])!);
  return score.slice(1).map((s) => s - score[0]);
}
