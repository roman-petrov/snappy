import type { Command } from "../Command";

import { BunPackage } from "../BunPackage";

export const BuildApp: Command = {
  description: `Build app for production.`,
  label: `💻 App`,
  name: `build:app`,
  run: BunPackage.run(`app`),
};
