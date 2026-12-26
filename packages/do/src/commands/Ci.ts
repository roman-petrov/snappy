import type { Command } from "../Command";

export const Ci: Command = {
  children: [`test`, `verify`, `build`],
  description: `Run tests, check, and build for production.`,
  label: `🔁 CI`,
  name: `ci`,
  parallel: true,
};
