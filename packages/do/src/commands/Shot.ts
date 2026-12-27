import type { Command } from "../Command";

import { Run } from "../Run";

export const Shot: Command = {
  description: `Update test snapshots.`,
  label: `📸 Shot`,
  name: `shot`,
  run: Run.shell(`bun test --isolate --update-snapshots`),
};
