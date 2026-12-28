import { drizzleAdapter } from "better-auth/adapters/drizzle";

import type { DbCoreDb } from "./DbCoreClient";

export const DbCoreAuthAdapter = (db: DbCoreDb) => drizzleAdapter(db, { provider: `pg` });
