import type { Recording } from "./recorder";

let worker: Worker | null = null;
let next = 1;
interface Answer { id: number; text?: string; weights?: number[]; error?: string }
const waiting = new Map<number, { resolve: (a: Answer) => void; reject: (e: Error) => void }>();

function send(job: { audio?: Float32Array; clear?: string; others?: string[] }): Promise<Answer> {
  if (!worker) {
    worker = new Worker(new URL("./transcribe.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<Answer>) => {
      const p = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      if (e.data.error) p?.reject(new Error(e.data.error));
      else p?.resolve(e.data);
    };
    worker.onerror = () => {
      waiting.forEach((p) => p.reject(new Error("The listening model could not start.")));
      waiting.clear();
      worker = null;
    };
  }
  const id = next++;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker!.postMessage({ id, ...job });
  });
}

export const prepareListening = async (): Promise<void> => void (await send({}));

async function to16k(rec: Recording): Promise<Float32Array> {
  const frames = Math.ceil((rec.samples.length / rec.rate) * 16000);
  const offline = new OfflineAudioContext(1, frames, 16000);
  const buffer = offline.createBuffer(1, rec.samples.length, rec.rate);
  buffer.getChannelData(0).set(rec.samples);
  const source = new AudioBufferSourceNode(offline, { buffer });
  source.connect(offline.destination);
  source.start();
  return (await offline.startRendering()).getChannelData(0);
}

/** How well each alternative spelling fits the recording compared with the clear one. On this device. */
export const weigh = async (rec: Recording, clear: string, others: string[]): Promise<number[]> =>
  (await send({ audio: await to16k(rec), clear, others })).weights ?? [];

/** Speech to text on this device. Sound markers like "[Music]" are dropped. */
export async function transcribe(rec: Recording): Promise<string> {
  return ((await send({ audio: await to16k(rec) })).text ?? "").replace(/[[(][^\])]*[\])]/g, "").trim();
}
