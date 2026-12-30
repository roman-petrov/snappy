import { S3Core } from "@snappy/s3-core";

import { DbCoreAuthAdapter } from "./DbCoreAuth";
import { DbCoreClient } from "./DbCoreClient";
import { DbCoreFeed } from "./DbCoreFeed";
import { DbCorePaymentLog, type DbCorePaymentLogRow } from "./DbCorePaymentLog";
import { DbCoreTasks } from "./DbCoreTasks";
import { DbCoreUserBalance } from "./DbCoreUserBalance";
import { DbCoreUserSettings } from "./DbCoreUserSettings";

export type { DbCoreFeedArtifact, DbCoreFeedEvent, DbCoreFeedPatch } from "./DbCoreFeed";

export type { DbCoreBalance } from "./DbCoreUserBalance";

export type { DbCoreSettings } from "./DbCoreUserSettings";

export type DbCoreAuth = ReturnType<typeof DbCoreAuthAdapter>;

export type DbCoreBalanceHistoryMeta = Record<string, unknown>;

export type DbCorePaymentLogEntry = Omit<DbCorePaymentLogRow, `userId`>;

export const DbCore = (connectionString: string) => {
  const db = DbCoreClient(connectionString);
  const paymentLog = DbCorePaymentLog(db);
  const auth = DbCoreAuthAdapter(db);
  const tasks = (userId: string) => DbCoreTasks(db, userId);

  const user = (id: string) => {
    const storage = S3Core.user(id);
    const balance = DbCoreUserBalance(db, id);
    const feed = DbCoreFeed(db, storage);
    const settings = DbCoreUserSettings(db, id);
    const log = { create: async (entry: DbCorePaymentLogEntry) => paymentLog.create({ ...entry, userId: id }) };

    return { balance, feed, id, paymentLog: log, settings };
  };

  return { auth, balance: DbCoreUserBalance, feed: DbCoreFeed, paymentLog, settings: DbCoreUserSettings, tasks, user };
};

export type DbCore = ReturnType<typeof DbCore>;

export type DbCoreUser = ReturnType<DbCore[`user`]>;
