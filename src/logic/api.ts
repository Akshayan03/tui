/** Shapes shared by the browser and the server. */
import { z } from "zod";
import { NEED_IDS } from "./needs";
import { SOUNDS } from "./sounds";

export const SoundSchema = z.enum(SOUNDS);

export const PackRequest = z.object({
  sound: SoundSchema,
  level: z.union([z.literal(2), z.literal(3), z.literal(4)]),
  interests: z.string().max(120),
  age: z.number().int().min(3).max(18),
});
export type PackRequest = z.infer<typeof PackRequest>;

export const TalkRequest = z.object({
  scenario: z.string().max(40),
  age: z.number().int().min(3).max(18),
  turns: z.array(z.object({ who: z.enum(["child", "tui"]), text: z.string().max(400) })).max(20),
});
export type TalkRequest = z.infer<typeof TalkRequest>;

export const Stats = z.object({
  age: z.number().int().min(3).max(18),
  days: z.number().int(),
  minutes: z.number().int(),
  sounds: z.array(
    z.object({
      sound: SoundSchema,
      level: z.string().max(20),
      /** Tries this week at any level. */
      weekTries: z.number().int(),
      /** Everything below is at the current level only, except selfAgreement. */
      tries: z.number().int(),
      decided: z.number().int(),
      percent: z.number().nullable(),
      previousPercent: z.number().nullable(),
      selfAgreement: z.number().nullable(),
    }),
  ).max(SOUNDS.length),
  talks: z.number().int(),
  engineAgreement: z.object({ same: z.number().int(), total: z.number().int() }),
});
export type Stats = z.infer<typeof Stats>;

/** What the AI sees of a speech check: patterns and choices only. */
export const PlanRequest = z.object({
  age: z.number().int().min(3).max(18),
  interests: z.string().max(80),
  needs: z.array(z.enum(NEED_IDS)).max(NEED_IDS.length),
  hasTherapist: z.boolean(),
  patterns: z.array(z.object({ what: z.string().max(80), words: z.number().int(), tested: z.number().int(), usuallyGoneBy: z.string().max(10) })).max(30),
  focus: z.array(z.object({ sound: SoundSchema, startAt: z.string().max(20) })).max(2),
  later: z.array(SoundSchema).max(SOUNDS.length),
  seeTherapist: z.boolean(),
  talkGoals: z.array(z.string().max(60)).max(5),
});
export type PlanRequest = z.infer<typeof PlanRequest>;

export type Source = "ai" | "built-in";
export interface PackReply { items: string[]; rejected: number; source: Source }
export interface TalkReply { reply: string; concern: string | null; done: boolean; source: Source }
export interface PlanReply { overview: string; home: string[]; source: Source }
export interface TextReply { text: string; source: Source }
