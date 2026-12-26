import type { Command } from "../Command";

export const Build: Command = {
  children: [`build:site`, `build:app`, `build:admin`, `build:server`, `build:app-android`],
  description: `Build site, app, admin, API server, and Android app for production.`,
  label: `📦 Build`,
  name: `build`,
  parallel: true,
};
