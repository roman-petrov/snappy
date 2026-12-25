import type { Command } from "../Command";

import { Run } from "../Run";

export const Lint: Command = {
  description: `Check lint issues.`,
  label: `🔍 Lint`,
  name: `lint`,
  run: Run.shell(`bun lint --no-script --type-aware --max-warnings=0`),
};
