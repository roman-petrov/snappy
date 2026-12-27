import type { Command } from "../Command";

import { BunPackage } from "../BunPackage";

export const BuildSite: Command = {
  description: `Build site for production.`,
  label: `🌐 Site`,
  locks: [`dist-site`],
  name: `build:site`,
  run: BunPackage.run(`site`),
};
