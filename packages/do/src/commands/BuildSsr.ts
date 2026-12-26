import { Process, type SpawnResult } from "@snappy/node";
import { join } from "node:path";

import type { Command, RunOptions } from "../Command";

export const BuildSsrRun = async (root: string, { capture }: RunOptions): Promise<number | SpawnResult> => {
  const result = await Process.spawn(
    join(root, `packages`, `site`),
    Process.toolArgv(`bun`, `vite`, [
      `build`,
      `--ssr`,
      `src/entry-server.tsx`,
      `--outDir`,
      join(root, `dist`, `site`, `server`),
    ]),
    capture ? { capture: true } : {},
  );

  return Process.exitCode(result) === 0 ? 0 : result;
};

export const BuildSsr: Command = {
  description: `Build site SSR for production.`,
  label: `⚡ SSR`,
  locks: [`dist-site`],
  name: `build:ssr`,
  run: BuildSsrRun,
};
