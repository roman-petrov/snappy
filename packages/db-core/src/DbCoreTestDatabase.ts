/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable no-await-in-loop */
import { SQL } from "bun";
import { generateDrizzleJson, generateMigration } from "drizzle-kit/api";

import * as schema from "./DbCoreSchema";

const sourceUrl = URL.parse(process.env[`SNAPPY_TEST_DATABASE_URL`] ?? ``);

export const testDatabaseEnabled =
  sourceUrl?.port === `55432` && [`127.0.0.1`, `[::1]`, `localhost`].includes(sourceUrl.hostname);

const databaseUrl = (name: string) => {
  const url = new URL(sourceUrl?.href ?? ``);
  url.pathname = `/${name}`;

  return url.toString();
};

export const testDatabase = (name: `snappy_settings_test` | `snappy_tasks_test`) => {
  const url = testDatabaseEnabled ? databaseUrl(name) : ``;
  const state: { ready?: Promise<void> } = {};

  const prepare = async (seed: string) => {
    const statements = await generateMigration(generateDrizzleJson({}), generateDrizzleJson(schema));
    const admin = new SQL(databaseUrl(`postgres`));

    const reset = async () => {
      await admin.unsafe(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await admin.unsafe(`CREATE DATABASE ${name}`);
    };
    await reset().finally(async () => admin.end());
    const sql = new SQL(url);

    const createSchema = async () => {
      for (const statement of statements) {
        await sql.unsafe(statement);
      }
      await sql.unsafe(seed);
    };
    await createSchema().finally(async () => sql.end());
  };

  const ready = async (seed: string) => {
    state.ready ??= prepare(seed);
    await state.ready;

    return url;
  };

  return { ready };
};
