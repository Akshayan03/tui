/**
 * Checks the sound scoring against macOS system voices: `npm run bench` (macOS only).
 * Each voice is tested as is and pitched up 1.2x, closer to a child's shorter vocal tract.
 * This is a sanity check on computer speech. It says nothing about accuracy on real children.
 */
import { execFile } from "node:child_process";
import { access, mkdir, readFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { neutralF3, scoreR, scoreS, shCentroid, type VoiceProfile } from "../src/engine/score";

const run = promisify(execFile);
const VOICES = ["Samantha", "Ava", "Junior", "Kathy", "Eddy (English (US))", "Flo (English (US))", "Sandy (English (US))"];
const R_YES = ["rabbit", "red", "ring", "run", "rock", "rake", "rest"];
const R_NO = ["wabbit", "wed", "wing", "won", "wok", "wake", "west"];
const S_YES = ["sun", "see", "sock", "sink", "sip"];
const S_NO = ["shun", "she", "shock", "think", "ship"];
const RATE = 48000;

/** Made once, then reused. */
const dir = "node_modules/.cache/humkite-words";
await mkdir(dir, { recursive: true });

async function speak(voice: string, text: string, name: string): Promise<Float32Array> {
  const base = join(dir, name.replace(/\W/g, "_"));
  if (!(await access(`${base}.wav`).then(() => true, () => false))) {
    const say = () => run("say", ["-v", voice, "-o", join(dir, "now.aiff"), text], { timeout: 8000, killSignal: "SIGKILL" });
    await say().catch(say);
    await run("afconvert", ["-f", "WAVE", "-d", `LEF32@${RATE}`, "-c", "1", join(dir, "now.aiff"), join(dir, "now.wav")]);
    await rename(join(dir, "now.wav"), `${base}.wav`);
  }
  const file = await readFile(`${base}.wav`);
  const at = file.indexOf("data") + 8;
  return new Float32Array(file.buffer.slice(file.byteOffset + at, file.byteOffset + at + Math.floor((file.length - at) / 4) * 4));
}

const shift = (x: Float32Array, by: number) =>
  Float32Array.from({ length: Math.floor(x.length / by) }, (_, i) => {
    const p = i * by;
    const k = Math.floor(p);
    return x[k] + (p - k) * ((x[k + 1] ?? 0) - x[k]);
  });

/** `passed` is the harmful kind of mistake: telling a child a wrong sound was right. */
type Tally = { right: number; missed: number; passed: number; unsure: number; refused: number };
const none = (): Tally => ({ right: 0, missed: 0, passed: 0, unsure: 0, refused: 0 });
const show = (t: Tally) => `${t.right} right, ${t.missed} clear ones missed, ${t.passed} wrong ones passed, ${t.unsure} sent to a grown-up, ${t.refused} refused`;

async function voice(name: string) {
  const texts = ["uhhh", "shhh", ...R_YES, ...R_NO, ...S_YES, ...S_NO];
  const audio = new Map<string, Float32Array>();
  for (const t of texts) audio.set(t, await speak(name, t, `${name}-${t}`));
  return [1, 1.2].map((by) => {
    // The app always records some quiet before and after the child speaks, so include it here.
    const get = (t: string) => {
      const x = shift(audio.get(t)!, by);
      const out = Float32Array.from({ length: x.length + RATE }, (_, i) => Math.sin(i * 12.9898 + (i % 997)) * 1e-4);
      x.forEach((v, i) => (out[i + RATE / 2] += v));
      return out;
    };
    const refF3 = neutralF3(get("uhhh"), RATE);
    const label = `${name}${by > 1 ? " (raised)" : ""}`;
    if (refF3 === null) return { label, r: none(), s: none(), note: "warm-up not accepted" };
    const profile: VoiceProfile = { refF3, shCentroid: shCentroid(get("shhh"), RATE), sampleRate: RATE };
    const tally = (score: typeof scoreR, yes: string[], no: string[]) => {
      const t = none();
      for (const [words, want] of [[yes, "yes"], [no, "not-yet"]] as const)
        for (const w of words) {
          const got = score(get(w), RATE, profile);
          if (!got.ok) t.refused++;
          else if (got.verdict === "close") t.unsure++;
          else if (got.verdict === want) t.right++;
          else if (want === "yes") t.missed++;
          else t.passed++;
        }
      return t;
    };
    return { label, r: tally(scoreR, R_YES, R_NO), s: tally(scoreS, S_YES, S_NO), note: "" };
  });
}

// One voice at a time: the macOS speech service can lock up when several speak at once.
const rows: Awaited<ReturnType<typeof voice>> = [];
for (const v of VOICES) rows.push(...(await voice(v).catch(() => [{ label: v, r: none(), s: none(), note: "voice not installed, or it did not answer" }])));
const sum = (k: "r" | "s") => rows.reduce((a, x) => ({ right: a.right + x[k].right, missed: a.missed + x[k].missed, passed: a.passed + x[k].passed, unsure: a.unsure + x[k].unsure, refused: a.refused + x[k].refused }), none());
for (const x of rows) console.log(x.note ? `${x.label}: ${x.note}` : `${x.label}\n  R vs W   ${show(x.r)}\n  S vs SH/TH  ${show(x.s)}`);
console.log(`\nAll voices\n  R vs W   ${show(sum("r"))}\n  S vs SH/TH  ${show(sum("s"))}`);
