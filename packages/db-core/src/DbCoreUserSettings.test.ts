import { describe, expect, it } from "vitest";

import { DbCoreClient } from "./DbCoreClient";
import { testDatabaseEnabled as enabled, testDatabase } from "./DbCoreTestDatabase";
import { DbCoreUserSettings } from "./DbCoreUserSettings";

const { ready } = testDatabase(`snappy_settings_test`);

const seed = `
      INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
      VALUES
        ('user-keep', 'Keep', 'keep@example.test', true, now(), now()),
        ('user-opus', 'Opus', 'opus@example.test', true, now(), now());
      INSERT INTO user_settings ("userId", "llmChatModel", "llmImageQuality", "aiTunnelKey", "aiTunnelDirect", "enabledPlugins")
      VALUES
        ('user-keep', 'deepseek-v4.1-flash-1214', 'hd', 'secret-key', true, '[]'::jsonb),
        ('user-opus', 'claude-opus-5.6', 'low', '', false, '[]'::jsonb);
    `;

const withDb = async (run: (db: ReturnType<typeof DbCoreClient>) => Promise<void>) => {
  const db = DbCoreClient(await ready(seed));
  try {
    await run(db);
  } finally {
    await db.$client.end();
  }
};

describe(`read`, () => {
  it.skipIf(!enabled)(`reads stored credentials with default reasoning effort`, async () => {
    await withDb(async db => {
      const settings = DbCoreUserSettings(db, `user-keep`);
      const row = await settings.read();

      expect(row.aiTunnelKey).toBe(`secret-key`);
      expect(row.aiTunnelDirect).toBe(true);
      expect(row.llmImageQuality).toBe(`hd`);
      expect(row.llmReasoningEffort).toBe(`high`);
    });
  });

  it.skipIf(!enabled)(`keeps a previously stored high-cost chat model`, async () => {
    await withDb(async db => {
      const settings = DbCoreUserSettings(db, `user-opus`);
      const row = await settings.read();

      expect(row.llmChatModel).toBe(`claude-opus-5.6`);
      expect(row.enabledModels.chat).toContain(`claude-opus-5.6`);
    });
  });
});

describe(`update`, () => {
  it.skipIf(!enabled)(`keeps stored credentials when reasoning effort changes`, async () => {
    await withDb(async db => {
      const settings = DbCoreUserSettings(db, `user-keep`);
      const current = await settings.read();
      const next = await settings.update({ ...current, enabledModels: undefined, llmReasoningEffort: `low` });

      expect(next.aiTunnelKey).toBe(`secret-key`);
      expect(next.llmReasoningEffort).toBe(`low`);
      await expect(settings.read()).resolves.toMatchObject({ aiTunnelKey: `secret-key`, llmReasoningEffort: `low` });
    });
  });
});
