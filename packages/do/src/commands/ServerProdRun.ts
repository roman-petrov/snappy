import type { Command } from "../Command";

import { Run } from "../Run";

const command = process.platform === `win32` ? `dist/server/snappy.exe` : `dist/server/snappy`;

export const ServerProdRun: Command = {
  description: `Run API server in production.`,
  label: `🏭 Server run`,
  name: `server:prod:run`,
  run: Run.background({ command, cwd: `.`, shutdown: { command: `docker compose down` } }),
};
