/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable no-await-in-loop */
import { _ } from "@snappy/core";

type Release = () => void;

const mutex = () => {
  let pending: Promise<void> = Promise.resolve();

  const acquire = async (): Promise<Release> => {
    let release: Release = _.noop;

    const next = new Promise<void>(resolve => {
      release = resolve;
    });

    const wait = pending;
    pending = wait.then(async () => next);
    await wait;

    return release;
  };

  return { acquire };
};

const locks = () => {
  const held = new Map<string, ReturnType<typeof mutex>>();

  const mutexOf = (name: string) => {
    const existing = held.get(name);
    if (existing !== undefined) {
      return existing;
    }

    const created = mutex();
    held.set(name, created);

    return created;
  };

  const acquire = async (names: readonly string[]): Promise<Release> => {
    const ordered = [...new Set(names)].toSorted();
    const releases: Release[] = [];
    for (const name of ordered) {
      releases.push(await mutexOf(name).acquire());
    }

    return () => {
      for (const release of releases.toReversed()) {
        release();
      }
    };
  };

  return { acquire };
};

const pool = (size: number) => {
  const capacity = Math.max(1, size);
  let active = 0;
  const waiting: (() => void)[] = [];

  const acquire = async () => {
    if (active < capacity) {
      active += 1;

      return;
    }

    await new Promise<void>(resolve => {
      waiting.push(resolve);
    });
  };

  const release = () => {
    const next = waiting.shift();
    if (next === undefined) {
      active -= 1;
    } else {
      next();
    }
  };

  return { acquire, release };
};

export const Schedule = { locks, pool };
