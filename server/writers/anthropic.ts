import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { Writer } from "./index";

const MODEL = "claude-opus-5-6";

/** The Claude API. Every request is billed to the account behind ANTHROPIC_API_KEY or `ant auth login`. */
export function anthropic(): Writer {
  const client = new Anthropic({ timeout: 45_000, maxRetries: 1 });
  return {
    name: "anthropic",
    async ask(schema, system, prompt, effort) {
      const response = await client.beta.messages.parse({
        model: MODEL,
        max_tokens: 8000,
        // If a safety classifier declines, the API retries on Anthropic's recommended fallback model.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system,
        messages: [{ role: "user", content: prompt }],
        output_config: { effort, format: betaZodOutputFormat(schema) },
      });
      if (response.stop_reason !== "end_turn" || !response.parsed_output) throw new Error(`no usable output: ${response.stop_reason}`);
      return response.parsed_output;
    },
    explain: (error) =>
      error instanceof Anthropic.AuthenticationError ? "not signed in"
      : error instanceof Anthropic.RateLimitError ? "rate limited"
      : error instanceof Anthropic.APIError ? `API error ${error.status ?? "connection"}`
      : error instanceof Error ? error.name : "unknown",
  };
}
