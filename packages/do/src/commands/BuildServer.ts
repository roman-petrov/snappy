/* eslint-disable functional/no-expression-statements */
import { Directory, Process } from "@snappy/node";
import { join } from "node:path";

import type { Command } from "../Command";

import { BuildSsrRun } from "./BuildSsr";

export const BuildServer: Command = {
  description: `Build SSR and API server for production.`,
  label: `🏭 Server`,
  locks: [`dist-site`],
  name: `build:server`,
  run: async (root, options) => {
    const ssr = await BuildSsrRun(root, options);
    if (Process.exitCode(ssr) !== 0) {
      return ssr;
    }

    const out = join(root, `dist`, `server`);
    const exe = process.platform === `win32` ? `snappy.exe` : `snappy`;
    Directory.remove(out);
    Directory.ensure(out);

    const result = await Process.spawn(
      root,
      [
        `bun`,
        `compile`,
        `--trim`,
        `--trim-locales=en,ru`,
        ...(process.env[`CI`] === undefined ? [`--development`] : [`--production`]),
        join(`packages`, `server`, `src`, `main.ts`),
        `--outfile`,
        join(out, exe),
      ],
      options.capture ? { capture: true } : {},
    );

    if (Process.exitCode(result) !== 0) {
      return result;
    }

    Directory.remove(join(root, `dist`, `site`, `server`));

    return 0;
  },
};
