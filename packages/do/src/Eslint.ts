import type { CommandRun } from "./Command";

import { Run } from "./Run";

const run = (fix = false): CommandRun =>
  Run.tool(`eslint`, [
    `--config`,
    `eslint.remaining.config.js`,
    `--concurrency`,
    `auto`,
    ...(fix ? [`--fix`] : []),
    `--max-warnings=0`,
    `.`,
  ]);

export const Eslint = { run };
