import { drizzle } from "drizzle-orm/bun-sql";

import * as schema from "./DbCoreSchema";

export const DbCoreClient = (connectionString: string) => drizzle(connectionString, { schema });

export type DbCoreDb = ReturnType<typeof DbCoreClient>;
