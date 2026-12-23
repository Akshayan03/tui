import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { z } from "zod";
import type { Writer } from "./index";

/** Runs a developer's own `claude` command, with no tools and nothing saved. One machine, never real families. */
export function claudeCli(run = execFile): Writer {
  return {
    name: "claude-cli",
    ask: (schema, system, prompt) =>
      new Promise((resolve, reject) => {
        // The command refuses the line that says which version of JSON Schema this is.
        const { $schema: _version, ...shape } = z.toJSONSchema(schema);
        // Without the key, the command uses the developer's own sign-in and can't run up an API bill.
        const { ANTHROPIC_API_KEY: _key, ANTHROPIC_AUTH_TOKEN: _token, ...env } = process.env;
        const child = run(
          "claude",
          ["-p", "--output-format", "json", "--tools", "", "--setting-sources", "", "--strict-mcp-config", "--disable-slash-commands", "--no-session-persistence",
            "--json-schema", JSON.stringify(shape), "--system-prompt", system],
          { env, cwd: tmpdir(), timeout: 60_000, maxBuffer: 1_000_000 },
          (error, stdout) => {
            if (error) return reject(new Error("the claude command failed"));
            try {
              const out = JSON.parse(String(stdout)) as { is_error?: boolean; structured_output?: unknown };
              if (out.is_error) throw new Error("no usable output");
              resolve(schema.parse(out.structured_output));
            } catch {
              reject(new Error("no usable output"));
            }
          },
        );
        child.stdin?.end(prompt);
      }),
    explain: (error) => (error instanceof Error ? error.message.slice(0, 60) : "unknown"),
  };
}
