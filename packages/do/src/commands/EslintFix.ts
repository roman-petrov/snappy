import type { Command } from "../Command";

import { Eslint as EslintRun } from "../Eslint";

export const EslintFix: Command = {
  description: `Fix ESLint issues.`,
  label: `🔧 ESLint`,
  name: `eslint-fix`,
  run: EslintRun.run(true),
};
