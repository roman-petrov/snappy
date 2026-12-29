import type { Command } from "../Command";

export const Build: Command = {
  children: [`build:site`, `build:app`, `build:admin`, `build:server`, `build:app-android`, `build:widgets`],
  description: `Build site, app, admin, API server, Android app, and MCP widgets for production.`,
  label: `📦 Build`,
  name: `build`,
  parallel: true,
};
