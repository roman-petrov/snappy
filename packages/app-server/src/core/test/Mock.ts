/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import type { Db, DbUser } from "@snappy/db";

import { vi } from "vitest";

const balanceMethods = () => ({ credit: vi.fn(), creditTopUp: vi.fn(), debit: vi.fn(), read: vi.fn(), set: vi.fn() });
const feedMethods = () => ({ create: vi.fn(), image: vi.fn(), list: vi.fn(), patch: vi.fn(), remove: vi.fn() });
const paymentLogCreate = () => vi.fn();
const userSettingsMethods = () => ({ read: vi.fn(), update: vi.fn() });

const taskMethods = () => ({
  addArtifact: vi.fn(),
  addCost: vi.fn(),
  addEvent: vi.fn(),
  addHuman: vi.fn(),
  addMessage: vi.fn(),
  answerHuman: vi.fn(),
  artifacts: vi.fn(),
  cancelHumans: vi.fn(),
  countOpenChildren: vi.fn(),
  create: vi.fn(),
  createProject: vi.fn(),
  find: vi.fn(),
  findHuman: vi.fn(),
  findProject: vi.fn(),
  listBoardUpdates: vi.fn(),
  listChildren: vi.fn(),
  listHumans: vi.fn(),
  listProjects: vi.fn(),
  listRoot: vi.fn(),
  messages: vi.fn(),
  update: vi.fn(),
});

const withLive = <T extends object>(factory: () => T) =>
  Object.assign(vi.fn(factory), { live: vi.fn(() => () => undefined) });

const createDbUser = (id = `test-user`): DbUser => ({
  balance: balanceMethods(),
  feed: feedMethods(),
  id,
  paymentLog: { create: paymentLogCreate() },
  settings: userSettingsMethods(),
});

const createDb = (): Db => {
  const user = vi.fn(createDbUser);

  return {
    auth: {} as Db[`auth`],
    balance: withLive(balanceMethods),
    feed: withLive(feedMethods),
    paymentLog: {
      create: vi.fn(),
      createOnce: vi.fn(),
      pendingAmount: vi.fn(),
      succeeded: vi.fn(),
      succeededAmount: vi.fn(),
    },
    settings: withLive(userSettingsMethods),
    tasks: vi.fn(taskMethods),
    user,
  };
};

export const Mock = { createDb, createDbUser };
