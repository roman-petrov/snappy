import type { Command } from "../Command";

import { Run } from "../Run";

export const FmtFix: Command = {
  description: `Fix format issues.`,
  label: `✨ Format`,
  name: `fmt-fix`,
  run: Run.shell(`bun fmt --no-script`),
};
