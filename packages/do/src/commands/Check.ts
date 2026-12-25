import type { Command } from "../Command";

import { Run } from "../Run";

export const Check: Command = {
  description: `Check TypeScript issues.`,
  label: `📘 Check`,
  name: `check`,
  run: Run.shell(`bun check --no-script`),
};
