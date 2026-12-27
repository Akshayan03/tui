/**
 * A backup the family or therapist saves themselves. Nobody else holds a copy, so it is locked with their password
 * before it leaves the page: these files end up in email and cloud folders.
 */
import { z } from "zod";
import { CaseSchema, type Case } from "./caseload";
import { SOUNDS } from "./sounds";
import { StudySchema, type Study } from "./study";
import type { AppState } from "./types";

export type Contents = { kind: "family"; t: number; state: AppState; others?: AppState[] } | { kind: "caseload"; t: number; cases: Case[] } | Study;

export class BackupError extends Error {
  constructor(readonly reason: "not-a-backup" | "wrong-password") {
    super(reason);
  }
}

export const MIN_PASSWORD = 8;
/** What OWASP advises for this kind of lock. It makes guessing slow and costs the owner under a second. */
const ROUNDS = 600_000;

const Envelope = z.object({ tuiBackup: z.literal(1), salt: z.base64(), iv: z.base64(), data: z.base64() });

// Only what a screen would fall over without. Everything else is filled in the way older saved data is.
const Dated = z.array(z.looseObject({ t: z.number() }));
const FamilySchema = z.looseObject({
  version: z.literal(1),
  child: z.looseObject({ nickname: z.string().max(60), age: z.number(), sounds: z.array(z.enum(SOUNDS)), needs: z.array(z.string()), interests: z.string(), hasTherapist: z.boolean() }),
  permissions: z.looseObject({ consentAt: z.number() }),
  levels: z.record(z.string(), z.number().int().min(0).max(4)),
  trials: z.array(z.looseObject({ id: z.string(), t: z.number(), sound: z.enum(SOUNDS), level: z.number().int().min(0).max(4), text: z.string(), verdict: z.enum(["yes", "close", "not-yet"]) })),
  talks: Dated, notes: Dated, guesses: Dated, checks: Dated,
  ladder: z.array(z.looseObject({ id: z.string(), text: z.string() })), myWords: z.array(z.string()), packs: z.array(z.looseObject({ items: z.array(z.looseObject({ text: z.string() })) })),
  tree: z.object({ flowers: z.number().int().min(0), day: z.string(), today: z.number() }),
});
const ContentsSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("family"), t: z.number(), state: FamilySchema, others: z.array(FamilySchema).max(20).optional() }),
  z.object({ kind: z.literal("caseload"), t: z.number(), cases: z.array(CaseSchema) }),
  StudySchema,
]);

const text64 = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
};
const bytes64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function keyFrom(password: string, salt: Uint8Array<ArrayBuffer>) {
  // Typed on another keyboard, the same accented letter can arrive as different bytes.
  const raw = await crypto.subtle.importKey("raw", new TextEncoder().encode(password.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ROUNDS }, raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function seal(contents: Contents, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await keyFrom(password, salt), new TextEncoder().encode(JSON.stringify(contents)));
  return JSON.stringify({ tuiBackup: 1, salt: text64(salt), iv: text64(iv), data: text64(new Uint8Array(data)) });
}

export async function unseal(file: string, password: string): Promise<Contents> {
  let box: z.infer<typeof Envelope>;
  try {
    box = Envelope.parse(JSON.parse(file));
  } catch {
    throw new BackupError("not-a-backup");
  }
  let plain: ArrayBuffer;
  try {
    plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes64(box.iv) }, await keyFrom(password, bytes64(box.salt)), bytes64(box.data));
  } catch {
    // A changed file and a wrong password look the same from here.
    throw new BackupError("wrong-password");
  }
  const contents = ContentsSchema.safeParse(JSON.parse(new TextDecoder().decode(plain)));
  if (!contents.success) throw new BackupError("not-a-backup");
  return contents.data as unknown as Contents;
}

const KEY = "tui-backed-up-v1";
type Saved = Partial<Record<Contents["kind"], number>>;
const saved = (): Saved => {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? "{}") as Saved | null) ?? {};
  } catch {
    return {};
  }
};
export const lastBackup = (kind: Contents["kind"]): number | null => saved()[kind] ?? null;
export function noteBackup(kind: Contents["kind"], t: number | undefined) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...saved(), [kind]: t }));
  } catch {
    // Only a reminder date.
  }
}
