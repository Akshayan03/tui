let cached: SpeechSynthesisVoice | null = null;

function pickVoice(): SpeechSynthesisVoice | null {
  if (cached) return cached;
  // Some browser voices, such as Chrome's "Google" ones, work by sending the text to a server. Only use voices on the device.
  const english = speechSynthesis.getVoices().filter((v) => v.localService).filter((v) => v.lang.startsWith("en-US") || v.lang === "en_US");
  const preferred = ["Ava", "Samantha", "Allison", "Aria", "Jenny"];
  cached = preferred.map((n) => english.find((v) => v.name.includes(n))).find(Boolean) ?? english[0] ?? null;
  return cached;
}

/** Browsers load their voices a moment after the page. */
const voicesReady = (): Promise<unknown> =>
  speechSynthesis.getVoices().length ? Promise.resolve() : new Promise((resolve) => {
    speechSynthesis.addEventListener("voiceschanged", resolve, { once: true });
    setTimeout(resolve, 600);
  });

let turn = 0;

/** Some voices spell the name out as letters. Text being followed word by word keeps its exact length. */
export const sayable = (text: string) => text.replace(/\bTui\b/g, "Tooey");

/** Speaks aloud with the device's own voice. Resolves when finished, or at once if speech is unavailable. */
export async function speak(text: string, options: { rate?: number; after?: number; onWord?: (charIndex: number) => void } = {}): Promise<void> {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const mine = ++turn;
  await voicesReady();
  if (options.after) await new Promise((r) => setTimeout(r, options.after));
  const voice = pickVoice();
  // The words are always on screen too, so silence is better than a voice that sends them away.
  if (!voice || mine !== turn) return;
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(options.onWord ? text : sayable(text));
    u.voice = voice;
    u.lang = "en-US";
    u.rate = options.rate ?? 0.85;
    // Some browsers never fire "end" (muted tab, no voices); do not leave a child waiting.
    const giveUp = setTimeout(resolve, 1500 + (text.length * 130) / u.rate);
    u.onend = u.onerror = () => {
      clearTimeout(giveUp);
      resolve();
    };
    u.onboundary = (e) => e.name === "word" && options.onWord?.(e.charIndex);
    speechSynthesis.speak(u);
  });
}

export function hush() {
  turn++;
  if ("speechSynthesis" in window) speechSynthesis.cancel();
}

/** A model S or SH. Speech engines read "sss" as letters, so make the hiss directly. SH sits lower and wider. */
export async function hiss(sound: "s" | "sh" = "s"): Promise<void> {
  const ctx = new AudioContext();
  const seconds = 0.9;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = new AudioBufferSourceNode(ctx, { buffer });
  const band = new BiquadFilterNode(ctx, { type: "bandpass", ...(sound === "s" ? { frequency: 7500, Q: 2.2 } : { frequency: 3200, Q: 1.6 }) });
  const gain = new GainNode(ctx, { gain: 0 });
  gain.gain.linearRampToValueAtTime(0.35, ctx.currentTime + 0.08);
  gain.gain.setValueAtTime(0.35, ctx.currentTime + seconds - 0.12);
  gain.gain.linearRampToValueAtTime(0, ctx.currentTime + seconds);
  source.connect(band).connect(gain).connect(ctx.destination);
  source.start();
  await new Promise((r) => setTimeout(r, seconds * 1000));
  void ctx.close();
}

const CHIMES = { good: [659, 988], flower: [523, 659, 784], visitor: [523, 659, 784, 1047] };
/** A few soft notes, for good news only. There is no sound for getting one wrong. */
export function chime(kind: keyof typeof CHIMES) {
  try {
    const ctx = new AudioContext();
    const notes = CHIMES[kind];
    notes.forEach((frequency, i) => {
      const at = ctx.currentTime + 0.02 + i * 0.11;
      const note = new OscillatorNode(ctx, { type: "sine", frequency });
      const gain = new GainNode(ctx, { gain: 0 });
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.12, at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
      note.connect(gain).connect(ctx.destination);
      note.start(at);
      note.stop(at + 0.55);
      if (i === notes.length - 1) note.onended = () => void ctx.close();
    });
  } catch {
    // Only decoration.
  }
}

export const sayItem = (item: { text: string; speak?: string | null }): Promise<void> =>
  item.speak === "hiss" ? hiss() : item.speak === "shh" ? hiss("sh") : item.speak === null ? Promise.resolve() : speak(item.speak ?? item.text);
