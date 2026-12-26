/** Makes the test sounds from the app's own computer voice: `npx tsx scripts/browser/sounds.ts <out folder>` */
import { writeFileSync } from "node:fs";
import { hiss, join, NEUTRAL, RATE, silence, vowel } from "../../src/engine/synth";
import { demoSay } from "../../src/logic/demo";

const out = process.argv[2];
function wav(name: string, x: Float32Array) {
  const b = Buffer.alloc(44 + x.length * 2);
  b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  x.forEach((v, i) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), 44 + i * 2));
  writeFileSync(`${out}/${name}.wav`, b);
}
wav("uh", join(silence(0.6), vowel(NEUTRAL, 270, 1.2, 1.3), silence(1.2)));
wav("sh", join(silence(0.6), hiss(3800, 1500, 1, 0.3), silence(1.2)));
wav("ree", join(silence(0.4), demoSay("ree", true).samples, silence(1.2)));
wav("wee", join(silence(0.4), demoSay("ree", false).samples, silence(1.2)));
wav("silence", silence(4));
// What the demo says, for the video
for (const text of ["ree", "ray", "rye", "row", "roo", "rah", "raw"]) for (const clear of [true, false]) wav(`say-${clear ? text : text.replace(/^r/, "w")}`, demoSay(text, clear).samples);
