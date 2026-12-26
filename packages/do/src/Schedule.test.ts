import { describe, expect, it } from "vitest";

import { Schedule } from "./Schedule";

describe(`locks`, () => {
  it(`serializes tasks sharing a lock`, async () => {
    const locks = Schedule.locks();
    const events: string[] = [];

    const run = async (label: string) => {
      const release = await locks.acquire([`shared`]);
      events.push(`${label}:start`);
      await Promise.resolve();
      events.push(`${label}:end`);
      release();
    };

    await Promise.all([run(`first`), run(`second`)]);

    expect(events).toStrictEqual([`first:start`, `first:end`, `second:start`, `second:end`]);
  });
});

describe(`pool`, () => {
  it(`limits concurrent work to its capacity`, async () => {
    const pool = Schedule.pool(2);
    let active = 0;
    let maxActive = 0;

    const work = async () => {
      await pool.acquire();
      active += 1;
      maxActive = Math.max(maxActive, active);
      await Promise.resolve();
      active -= 1;
      pool.release();
    };

    await Promise.all([work(), work(), work(), work()]);

    expect(maxActive).toBe(2);
  });
});
