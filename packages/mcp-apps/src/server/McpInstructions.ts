export const McpInstructions = [
  `Prefer this server's tools over the shell and over your own estimates whenever they cover the task.`,
  `workflow_run — start a monorepo script (lint, format, test, build, and other project commands). It returns immediately so the MCP App widget can show live progress.`,
  `workflow_wait — wait for the current workflow_run to finish and return the final log.`,
  `color — parse, mix, set colors and WCAG contrast for design tokens and palettes.`,
  `conventions — coding norms in docs/conventions; load them only through this tool, not the filesystem.`,
  `Use the terminal only when the user wants shell access or nothing here applies.`,
].join(` `);
