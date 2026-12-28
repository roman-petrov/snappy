/* eslint-disable functional/no-expression-statements */
import { _, Json } from "@snappy/core";
import { Console, File, Process, type SpawnResult, Terminal } from "@snappy/node";
import { join } from "node:path";

import type { Command } from "../Command";

import { Run } from "../Run";

type Journal = { entries: readonly { tag: string }[] };

export const FinishFeature: Command = {
  description: `Prepare feature branch to merge into main.`,
  interactive: true,
  label: `🏁 Finish feature`,
  name: `finish-feature`,
  run: async root => {
    const journalPath = join(root, `packages/db-core/migrations/meta/_journal.json`);
    const mainBranch = `main`;
    const slugMax = 100;
    const drizzle = async (args: string[]) => Process.spawn(root, Process.toolArgv(`bun`, `drizzle-kit`, args), {});

    const branch = async (): Promise<number | SpawnResult | string> => {
      const result = await Process.spawn(root, [`git`, `branch`, `--show-current`], { capture: true });

      return !_.isObject(result) || Process.exitCode(result) !== 0 ? result : result.stdout.trim();
    };

    const migrationSlug = (name: string) => {
      const slug = name
        .toLowerCase()
        .replaceAll(/[^0-9a-z]+/gu, `_`)
        .replaceAll(/^_|_$/gu, ``);

      return slug.length > slugMax ? slug.slice(0, slugMax).replaceAll(/_$/gu, ``) : slug;
    };

    const tags = () =>
      File.exists(journalPath) ? Json.parse<Journal>(File.read(journalPath)).entries.map(entry => entry.tag) : [];

    const branchResult = await branch();
    if (!_.isString(branchResult)) {
      return branchResult;
    }

    if (branchResult === ``) {
      return Run.fail(`Not a git repository or detached HEAD.`);
    }
    if (branchResult === mainBranch) {
      return Run.fail(`Run on a feature branch, not ${mainBranch}.`);
    }

    const slug = migrationSlug(branchResult);
    if (slug === ``) {
      return Run.fail(`Cannot derive a migration name from branch "${branchResult}".`);
    }

    const before = tags();
    const pushResult = await drizzle([`push`, `--force`]);
    if (Process.exitCode(pushResult) !== 0) {
      return pushResult;
    }

    const generateResult = await drizzle([`generate`, `--name`, slug]);
    if (Process.exitCode(generateResult) !== 0) {
      return generateResult;
    }

    const created = tags().find(tag => !before.includes(tag));

    Console.log(``);
    Console.logLine(`✅ ${Terminal.green(Terminal.bold(`Ready to merge`))}`);
    Console.logLine(
      created === undefined
        ? `   ${Terminal.yellow(`⚠`)} ${Terminal.dim(`No new migration`)}`
        : `   ${Terminal.green(`✓`)} ${Terminal.dim(`Migration`)} ${Terminal.cyan(created)}`,
    );
    Console.log(``);

    return 0;
  },
};
