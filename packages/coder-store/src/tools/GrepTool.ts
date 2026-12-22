import { AgentTool } from "@snappy/agent";
import { Bilingual } from "@snappy/intl";
import { z } from "zod";

import { ToolSchema, type WorkspaceAgentTool } from "../core";

const formatContent = (lines: { kind: `context` | `match`; line: number; path: string; text: string }[]) =>
  lines
    .map(entry => {
      const separator = entry.kind === `match` ? `:` : `-`;

      return `${entry.path}${separator}${String(entry.line)}${separator}${entry.text}`;
    })
    .join(`\n`);

export const GrepTool: WorkspaceAgentTool = workspace =>
  AgentTool({
    description: `Search file contents with a regex. Returns path:line:text matches by default. Use glob to narrow scope, outputMode files/count for summaries, and context for nearby lines. Then read the matching range.`,
    execute: async input => {
      const result = await workspace.grep(input);

      if (`error` in result) {
        return result.error === `path_traversal`
          ? `Path is outside workspace root.`
          : result.error === `grep_invalid_pattern`
            ? `Invalid regex pattern.`
            : result.error === `grep_invalid_glob`
              ? `Invalid glob scope.`
              : `Unable to scan files right now.`;
      }

      const { counts, files, lines, matchCount, outputMode, scopeGlob, truncated } = result.result;

      const empty =
        outputMode === `files` ? files.length === 0 : outputMode === `count` ? counts.length === 0 : matchCount === 0;
      if (empty) {
        return `No matches for pattern in ${scopeGlob}.`;
      }

      const body =
        outputMode === `files`
          ? files.join(`\n`)
          : outputMode === `count`
            ? counts.map(entry => `${entry.path}:${String(entry.count)}`).join(`\n`)
            : formatContent(lines);

      return truncated ? `${body}\n...[truncated: hit maxHits limit]` : body;
    },
    formatCall: ({ glob, pattern }, status, locale) => {
      const scope = glob ?? `**/*`;

      return Bilingual.status(
        locale,
        status === `running`,
        [`Searching "${pattern}" in ${scope}`, `Ищу "${pattern}" в ${scope}`],
        [`Searched "${pattern}" in ${scope}`, `Нашел "${pattern}" в ${scope}`],
      );
    },
    inputSchema: z.object({
      caseInsensitive: z.boolean().optional().describe(`Enable case-insensitive search when true.`),
      context: z
        .number()
        .int()
        .min(0)
        .max(workspace.limits.grepContextLimit)
        .optional()
        .describe(`Nearby lines to include around each match. Range 0-3.`),
      glob: ToolSchema.glob(workspace.limits.globPatternMaxChars).optional(),
      maxHits: z
        .number()
        .int()
        .min(1)
        .max(workspace.limits.grepMaxHitsLimit)
        .optional()
        .describe(`Maximum number of matching lines, files, or count rows to return.`),
      outputMode: z
        .enum([`content`, `count`, `files`])
        .optional()
        .describe(`content returns path:line:text, files returns matching paths, count returns path:count.`),
      pattern: z.string().min(1).max(workspace.limits.grepPatternMaxChars).describe(`Regex pattern to search for.`),
    }),
  });
