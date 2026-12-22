/**
 * Tests the first speech check on macOS voices: `npm run bench:check` (macOS only). The first run makes
 * the speech, about four minutes; later runs reuse it from node_modules/.cache.
 * Cut-offs in src/logic/check.ts were set on FIT voices only. HELD_OUT voices were never used for that,
 * so their numbers are the ones to quote. Computer speech only: it says nothing about real children.
 * `--fit` prints the cut-off for each variant. `--list` names every mistake; never move a cut-off because of a HELD_OUT one.
 */
import { execFile, fork } from "node:child_process";
import { access, mkdir, readFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { evidence } from "../src/audio/choose";
import { SENTENCES, suggest, swap } from "../src/logic/check";

const FIT = ["Samantha", "Ava", "Junior"];
const HELD_OUT = ["Kathy", "Eddy (English (US))", "Flo (English (US))", "Sandy (English (US))"];
const DIR = "node_modules/.cache/tui-voices";
const run = promisify(execFile);

/** Every way each sentence is spoken: clearly, then with each pattern applied throughout. */
const READINGS = SENTENCES.flatMap((s) =>
  ["clear", ...new Set(s.targets.flatMap((t) => t.variants.map((x) => x.pattern)))].map((said) => {
    const wrong = (t: (typeof s.targets)[number]) => t.variants.find((x) => x.pattern === said)?.heard ?? "clear";
    return { s, said, wrong, spoken: s.targets.reduce((text, t) => (wrong(t) === "clear" ? text : swap(text, t.word, wrong(t))), s.text) };
  }));
const fileFor = (voice: string, text: string) => join(DIR, `${voice}_${text}`.replace(/[^A-Za-z]+/g, "-") + ".wav");

/** One at a time: the macOS speech service can lock up when several voices speak at once. */
async function makeSpeech(voice: string) {
  await mkdir(DIR, { recursive: true });
  for (const { spoken } of READINGS) {
    const file = fileFor(voice, spoken);
    if (await access(file).then(() => true, () => false)) continue;
    const say = () => run("say", ["-v", voice, "-o", join(DIR, "now.aiff"), spoken], { timeout: 8000, killSignal: "SIGKILL" });
    await say().catch(say);
    await run("afconvert", ["-f", "WAVE", "-d", "LEF32@16000", "-c", "1", join(DIR, "now.aiff"), join(DIR, "now.wav")]);
    await rename(join(DIR, "now.wav"), file);
  }
}

type Row = { voice: string; key: string; said: string; truth: string; got: string; value: number };

if (process.send) {
  const voice = process.argv[2];
  const T = await import("@huggingface/transformers");
  const id = "onnx-community/whisper-tiny.en";
  const [model, processor, tokenizer] = await Promise.all([
    T.WhisperForConditionalGeneration.from_pretrained(id, { dtype: "q8", session_options: { intraOpNumThreads: 2 } }), T.AutoProcessor.from_pretrained(id), T.AutoTokenizer.from_pretrained(id),
  ]);
  const load = async (text: string) => {
    const f = await readFile(fileFor(voice, text));
    const at = f.indexOf("data") + 8;
    const x = new Float32Array(f.buffer.slice(f.byteOffset + at, f.byteOffset + at + Math.floor((f.length - at) / 4) * 4));
    const out = new Float32Array(x.length + 16000);
    out.set(x, 8000);
    return out;
  };
  const rows: Row[] = [];
  for (const { s, said, wrong, spoken } of READINGS) {
    const variants = s.targets.flatMap((t) => t.variants.map((x) => ({ t, x })));
    const e = await evidence({ model, processor, tokenizer, Tensor: T.Tensor }, await load(spoken), s.text, variants.map((y) => swap(s.text, y.t.word, y.x.heard)));
    for (const t of s.targets) {
      const mine = t.variants.map((x) => e[variants.findIndex((y) => y.x === x)]);
      const got = suggest(t, mine);
      t.variants.forEach((x, i) => rows.push({ voice, key: `${t.word}>${x.heard}`, said, truth: wrong(t), got, value: mine[i] }));
    }
  }
  process.send(rows, () => process.exit(0));
} else {
  const fit = process.argv.includes("--fit");
  const one = (voice: string) => new Promise<Row[]>((resolve, reject) => {
    const child = fork(fileURLToPath(import.meta.url), [voice], { stdio: ["ignore", "ignore", "ignore", "ipc"] });
    let rows: Row[] = [];
    child.on("message", (m) => (rows = m as Row[]));
    child.on("exit", () => (rows.length ? resolve(rows) : reject(new Error(`No result for ${voice}`))));
  });
  const all: Row[] = [];
  const scoring: Promise<unknown>[] = [];
  // Each voice is scored while the next one is being spoken.
  for (const voice of fit ? FIT : [...FIT, ...HELD_OUT]) {
    await makeSpeech(voice);
    scoring.push(one(voice).then((rows) => all.push(...rows)));
    if (scoring.length % 4 === 0) await Promise.all(scoring);
  }
  await Promise.all(scoring);
  if (fit) {
    for (const key of new Set(all.map((r) => r.key))) {
      const heard = key.split(">")[1];
      const right = all.filter((r) => r.key === key && r.truth === "clear").map((r) => r.value);
      const wrong = all.filter((r) => r.key === key && r.truth === heard).map((r) => r.value);
      console.log(key, "clear max", Math.max(...right).toFixed(1), "changed min", Math.min(...wrong).toFixed(1), "cut", ((Math.max(...right) + Math.min(...wrong)) / 2).toFixed(1));
    }
  } else
    for (const [name, voices] of [["Voices used to set the cut-offs", FIT], ["Voices never used before", HELD_OUT]] as const) {
      const words = [...new Map(all.filter((r) => voices.includes(r.voice)).map((r) => [`${r.voice}|${r.key.split(">")[0]}|${r.said}`, r])).values()];
      const n = (f: (r: Row) => boolean) => words.filter(f).length;
      console.log(`${name} (${new Set(words.map((w) => w.voice)).size})
  Clear words, ${n((r) => r.truth === "clear")}: ${n((r) => r.truth === "clear" && r.got === "clear")} heard as clear, ${n((r) => r.truth === "clear" && r.got === "unsure")} unsure, ${n((r) => r.truth === "clear" && !["clear", "unsure"].includes(r.got))} wrongly flagged
  Changed words, ${n((r) => r.truth !== "clear")}: ${n((r) => r.truth !== "clear" && r.got === r.truth)} named correctly, ${n((r) => r.truth !== "clear" && r.got === "unsure")} unsure, ${n((r) => r.truth !== "clear" && r.got !== r.truth && !["clear", "unsure"].includes(r.got))} flagged as another change, ${n((r) => r.truth !== "clear" && r.got === "clear")} missed`);
      const bad = words.filter((r) => r.got !== r.truth && r.got !== "unsure").map((r) => `${r.key.split(">")[0]} said ${r.truth}, heard ${r.got} (${r.voice.split(" ")[0]})`);
      if (process.argv.includes("--list")) console.log("    " + bad.join("\n    "));
    }
}
