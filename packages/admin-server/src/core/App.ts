/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable functional/no-expression-statements */
import type { ServerApp } from "@snappy/server-module";

import { Config } from "@snappy/config";
import { AdminDb, Db } from "@snappy/db";
import { Rpc } from "@snappy/rpc/server";

import { Auth } from "./Auth";
import { RpcContract } from "./RpcContract";
import { Session } from "./Session";
import { Users } from "./Users";

export type AppConfig = { app: ServerApp };

export const App = async ({ app }: AppConfig) => {
  const room = `admin`;
  const db = Db(Config.dbUrl());
  const adminDb = AdminDb(Config.dbUrl());
  const auth = Auth();

  auth.registerHttp(app);

  Rpc.mount(app, RpcContract, {
    context: ({ req }) => ({
      admin: Session.verify(req.headers.get(`cookie`) ?? undefined) ? (true as const) : undefined,
    }),
    modules: { auth, users: Users({ adminDb, db, room }) },
    userId: () => room,
  });
};
