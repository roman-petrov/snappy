import type { Command } from "../Command";

import { Run } from "../Run";

export const LintFix: Command = {
  description: `Fix lint issues.`,
  label: `🔧 Lint`,
  name: `lint-fix`,
  run: Run.shell(`bun lint --no-script --type-aware --max-warnings=0 --fix`),
};
