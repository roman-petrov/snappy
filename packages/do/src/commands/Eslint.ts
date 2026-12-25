import type { Command } from "../Command";

import { Eslint as EslintRun } from "../Eslint";

export const Eslint: Command = {
  description: `Check ESLint issues.`,
  label: `🔍 ESLint`,
  name: `eslint`,
  run: EslintRun.run(),
};
