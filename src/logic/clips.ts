import type { Recording } from "../audio/recorder";

/** Recordings kept for the therapist, on this device only, and only when the family opted in. */
const open = (): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open("hoomi-clips", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("clips");
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function run<T>(mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = action(db.transaction("clips", mode).objectStore("clips"));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export const CLIP_DAYS = 30;

interface Clip extends Recording {
  t: number;
}

export const saveClip = (id: string, rec: Recording) => run("readwrite", (s) => s.put({ ...rec, t: Date.now() } satisfies Clip, id));
export const loadClip = (id: string) => run<Clip | undefined>("readonly", (s) => s.get(id));

const ids = async () => (await run("readonly", (s) => s.getAllKeys())) as string[];
export async function deleteClips(which: (id: string) => boolean) {
  for (const id of await ids()) if (which(id)) await run("readwrite", (s) => s.delete(id));
}

/** Deletes every child's clips past the limit. */
export async function expireClips(now: number) {
  for (const id of await ids()) {
    const clip = await loadClip(id);
    if (clip && clip.t < now - CLIP_DAYS * 86_400_000) await run("readwrite", (s) => s.delete(id));
  }
}

export async function playClip(id: string): Promise<boolean> {
  const clip = await loadClip(id);
  if (clip) playRecording(clip);
  return clip !== undefined;
}

export function playRecording(clip: Recording) {
  const ctx = new AudioContext();
  const buffer = ctx.createBuffer(1, clip.samples.length, clip.rate);
  buffer.getChannelData(0).set(clip.samples);
  const source = new AudioBufferSourceNode(ctx, { buffer });
  source.connect(ctx.destination);
  source.onended = () => void ctx.close();
  source.start();
}
