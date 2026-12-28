import { Config } from "@snappy/config";

export default {
  dbCredentials: { url: Config.dbUrl() },
  dialect: `postgresql`,
  out: `packages/db-core/migrations`,
  schema: `packages/db-core/src/DbCoreSchema.ts`,
};
