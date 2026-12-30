import type { Db } from "@snappy/db";

import { Settings } from "@snappy/ui-core";

import type { BetterAuth } from "./BetterAuth";

import { AppLog } from "./AppLog";

const dbUserFromId = (db: Db, id: string | undefined) => (id === undefined || id === `` ? undefined : db.user(id));

const context = async (betterAuth: BetterAuth, headers: Headers, db: Db) => {
  const session = await betterAuth.api.getSession({ headers });
  if (session === null) {
    return undefined;
  }
  const { email, id } = session.user;
  const dbUser = db.user(id);
  const log = AppLog({ email, userId: id });

  return { dbUser, email, locale: Settings({ headers }).locale, log };
};

const resolve = async (betterAuth: BetterAuth, headers: Headers, db: Db) => {
  const contextValue = await context(betterAuth, headers, db);

  return contextValue === undefined ? undefined : { dbUser: contextValue.dbUser, log: contextValue.log };
};

export const Session = { context, dbUserFromId, resolve };
