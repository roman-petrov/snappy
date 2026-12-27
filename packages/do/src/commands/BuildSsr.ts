/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-try-statements */
import { Console } from "@snappy/node";

import type { Command, RunOptions } from "../Command";

import { BunPackage } from "../BunPackage";

export const BuildSsrRun = async (root: string, _options: RunOptions): Promise<number> => {
  try {
    return await BunPackage.buildSsr(root);
  } catch (error: unknown) {
    Console.errorLine(error instanceof Error ? (error.stack ?? error.message) : String(error));

    return 1;
  }
};

export const BuildSsr: Command = {
  description: `Build site SSR for production.`,
  label: `⚡ SSR`,
  locks: [`dist-site`],
  name: `build:ssr`,
  run: BuildSsrRun,
};
