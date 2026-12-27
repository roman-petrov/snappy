import type { Command } from "../Command";

import { BunPackage } from "../BunPackage";

export const BuildAdmin: Command = {
  description: `Build admin for production.`,
  label: `🛡️ Admin`,
  name: `build:admin`,
  run: BunPackage.run(`admin`),
};
