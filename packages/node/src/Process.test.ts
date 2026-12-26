/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import { Process } from "./Process";

describe(`spawnShell`, () => {
  it(`captures a fast command without waiting forever for close`, async () => {
    const result = await Process.spawnShell(import.meta.dirname, `bun -e "console.log(42)"`, { capture: true });
    const stdout = typeof result === `object` ? result.stdout : ``;

    expect(Process.exitCode(result)).toBe(0);
    expect(stdout).toContain(`42`);
  });

  it(`captures several fast commands in parallel`, async () => {
    const results = await Promise.all(
      [`1`, `2`, `3`, `4`, `5`, `6`, `7`, `8`].map(async value =>
        Process.spawnShell(import.meta.dirname, `bun -e "console.log(${value})"`, { capture: true }),
      ),
    );

    expect(results.map(result => Process.exitCode(result))).toStrictEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
});
