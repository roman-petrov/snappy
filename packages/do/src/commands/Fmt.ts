import type { Command } from "../Command";

import { Run } from "../Run";

export const Fmt: Command = {
  description: `Check format issues.`,
  label: `✨ Format`,
  name: `fmt`,
  run: Run.shell(`bun fmt --check --no-script`),
};
