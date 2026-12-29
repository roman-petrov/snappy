import type { Command } from "../Command";

import { Run } from "../Run";

export const BuildWidgets: Command = {
  description: `Build MCP widgets into single HTML files.`,
  label: `🧩 Widgets`,
  name: `build:widgets`,
  run: Run.shell(`bun packages/mcp-apps/src/bin/Build.ts`),
};
