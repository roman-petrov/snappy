import { describe, expect, it } from "vitest";

import { DbCoreClient } from "./DbCoreClient";
import { DbCoreTasks } from "./DbCoreTasks";
import { testDatabaseEnabled as enabled, testDatabase } from "./DbCoreTestDatabase";

const { ready } = testDatabase(`snappy_tasks_test`);

const seed = `
      INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt")
      VALUES
        ('user-a', 'Alice', 'alice@example.test', true, now(), now()),
        ('user-b', 'Bob', 'bob@example.test', true, now(), now());
    `;

const withDb = async (run: (db: ReturnType<typeof DbCoreClient>) => Promise<void>) => {
  const db = DbCoreClient(await ready(seed));
  try {
    await run(db);
  } finally {
    await db.$client.end();
  }
};

describe(`messages`, () => {
  it.skipIf(!enabled)(`returns an empty list for another user's task`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const stranger = DbCoreTasks(db, `user-a`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `secret`, title: `B` });
      await owner.addMessage(task.id, `user`, `private`);

      await expect(stranger.messages(task.id)).resolves.toStrictEqual([]);
      await expect(stranger.listHumans(task.id)).resolves.toStrictEqual([]);
      await expect(stranger.artifacts(task.id)).resolves.toStrictEqual([]);
    });
  });
});

describe(`addMessage`, () => {
  it.skipIf(!enabled)(`rejects a write against another user's task`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const stranger = DbCoreTasks(db, `user-a`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `secret`, title: `B` });

      await expect(stranger.addMessage(task.id, `user`, `injected`)).rejects.toThrow(`Expected row`);
      await expect(owner.messages(task.id)).resolves.toStrictEqual([]);
    });
  });
});

describe(`addEvent`, () => {
  it.skipIf(!enabled)(`assigns unique seq values under concurrent writes`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `race`, title: `R` });

      const events = await Promise.all(
        Array.from({ length: 20 }, async (_, index) => owner.addEvent(task.id, `race`, { index })),
      );

      const sequences = events.map(event => event.seq).toSorted((left, right) => left - right);

      expect((await owner.addEvent(task.id, `race`)).seq).toBe(21);
      expect(sequences).toStrictEqual(Array.from({ length: 20 }, (_, index) => index + 1));
    });
  });

  it.skipIf(!enabled)(`rejects an event against another user's task`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const stranger = DbCoreTasks(db, `user-a`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `secret`, title: `B` });

      await expect(stranger.addEvent(task.id, `task.hijack`)).rejects.toThrow(`Expected row`);
      expect((await owner.addEvent(task.id, `status`)).seq).toBe(1);
    });
  });
});

describe(`findHuman`, () => {
  it.skipIf(!enabled)(`hides another user's human request`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const stranger = DbCoreTasks(db, `user-a`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `secret`, title: `B` });
      const human = await owner.addHuman({ question: `secret?`, taskId: task.id });

      await expect(stranger.findHuman(human.id)).resolves.toBeUndefined();
    });
  });
});

describe(`answerHuman`, () => {
  it.skipIf(!enabled)(`does not answer another user's pending request`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const stranger = DbCoreTasks(db, `user-a`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `secret`, title: `B` });
      const human = await owner.addHuman({ question: `secret?`, taskId: task.id });

      await expect(stranger.answerHuman(human.id, { text: `hijack` })).resolves.toBeUndefined();
      await expect(owner.findHuman(human.id)).resolves.toMatchObject({ status: `pending` });
    });
  });

  it.skipIf(!enabled)(`answers a pending request only once`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const task = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `ask`, title: `Q` });
      const human = await owner.addHuman({ question: `go?`, taskId: task.id });
      const first = await owner.answerHuman(human.id, { text: `yes` });
      const second = await owner.answerHuman(human.id, { text: `no` });

      expect(first?.status).toBe(`answered`);
      expect(second).toBeUndefined();
      await expect(owner.findHuman(human.id)).resolves.toMatchObject({ answer: { text: `yes` }, status: `answered` });
    });
  });
});

describe(`create`, () => {
  it.skipIf(!enabled)(`rejects a parent task owned by another user`, async () => {
    await withDb(async db => {
      const owner = DbCoreTasks(db, `user-b`);
      const stranger = DbCoreTasks(db, `user-a`);
      const parent = await owner.create({ autonomy: `auto`, flowId: `general`, goal: `secret`, title: `B` });

      await expect(
        stranger.create({ autonomy: `auto`, flowId: `general`, goal: `child`, parentTaskId: parent.id, title: `A` }),
      ).rejects.toThrow(`Expected row`);
    });
  });
});
