import type { z } from "zod";

export type Effort = "low" | "medium";

/** Anything that can turn instructions into a checked answer. The rest of the server never knows which one it is. */
export interface Writer {
  name: string;
  ask<T>(schema: z.ZodType<T>, system: string, prompt: string, effort: Effort): Promise<T>;
  /** Why a request failed, in words that are safe to log. Never includes what was sent. */
  explain(error: unknown): string;
}

/**
 * TUI_AI picks the writer. It is off unless someone turns it on by name, so a key lying around on a machine can never
 * start a bill, and a server with no AI is a complete product.
 *   off         (default) built-in words only
 *   anthropic   the Claude API. Billed. Needs an owner decision before real families use it
 *   claude-cli  a developer's own `claude` command, for trying prompts on one machine. Refuses to run in production
 */
export async function pickWriter(env: NodeJS.ProcessEnv = process.env): Promise<Writer | null> {
  switch (env.TUI_AI ?? "off") {
    case "off": return null;
    case "anthropic": return (await import("./anthropic")).anthropic();
    case "claude-cli":
      if (env.NODE_ENV === "production") throw new Error("TUI_AI=claude-cli is for development only.");
      return (await import("./claude-cli")).claudeCli();
    default: throw new Error(`TUI_AI must be off, anthropic or claude-cli, not "${env.TUI_AI}".`);
  }
}
