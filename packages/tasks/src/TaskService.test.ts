// cspell:word AQID
/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable unicorn/no-null */
import type { Ai } from "@snappy/ai";
import type { Db, DbProject, DbTask, DbTaskArtifact, DbTaskEvent, DbTaskHumanRequest, DbTaskMessage } from "@snappy/db";

import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import type { TaskPluginContext, TaskServerPlugin } from "./Plugin";

import { TaskService } from "./TaskService";

const userId = `user-1`;

const settings = {
  aiTunnelDirect: false,
  aiTunnelKey: ``,
  enabledPlugins: [`work`],
  llmChatModel: `chat`,
  llmImageModel: `image`,
  llmImageQuality: `low` as const,
  llmReasoningEffort: `high` as const,
  llmSpeechRecognitionModel: `speech`,
  llmVisionModel: `vision`,
  llmWebSearchModel: `search`,
};

const now = () => new Date(`2026-01-01T00:00:00.000Z`);

const memoryDb = (readSettings = () => settings) => {
  const tasks = new Map<string, DbTask>();
  const messages = new Map<string, DbTaskMessage[]>();
  const humans = new Map<string, DbTaskHumanRequest>();
  const artifacts = new Map<string, DbTaskArtifact[]>();
  const events = new Map<string, DbTaskEvent[]>();
  const projects = new Map<string, DbProject>();

  const ready = async () => {
    await Promise.resolve();
  };

  const apiFor = (ownerId: string) => ({
    addArtifact: async (input: {
      kind: string;
      metadata?: Record<string, unknown>;
      mime?: string;
      taskId: string;
      text?: string;
      title?: string;
      url?: string;
    }) => {
      await ready();
      const row: DbTaskArtifact = {
        createdAt: now(),
        id: crypto.randomUUID(),
        kind: input.kind,
        metadata: input.metadata ?? {},
        mime: input.mime ?? ``,
        taskId: input.taskId,
        text: input.text ?? ``,
        title: input.title ?? ``,
        url: input.url ?? ``,
      };
      artifacts.set(input.taskId, [...(artifacts.get(input.taskId) ?? []), row]);

      return row;
    },
    addCost: async (id: string, amount: number) => {
      await ready();
      const row = tasks.get(id);
      if (row === undefined) {
        throw new Error(`task not found`);
      }
      const next = { ...row, spentRub: row.spentRub + amount, updatedAt: now() };
      tasks.set(id, next);

      return next;
    },
    addEvent: async (taskId: string, type: string, payload: Record<string, unknown> = {}) => {
      await ready();
      const list = events.get(taskId) ?? [];

      const row: DbTaskEvent = {
        createdAt: now(),
        id: crypto.randomUUID(),
        payload,
        seq: list.length + 1,
        taskId,
        type,
      };
      events.set(taskId, [...list, row]);

      return row;
    },
    addHuman: async (input: {
      kind?: string;
      options?: unknown[];
      question: string;
      sourceRunId?: string;
      sourceTaskId?: string;
      taskId: string;
    }) => {
      await ready();
      const row: DbTaskHumanRequest = {
        answer: null,
        answeredAt: null,
        createdAt: now(),
        id: crypto.randomUUID(),
        kind: input.kind ?? `question`,
        options: input.options ?? [],
        question: input.question,
        sourceRunId: input.sourceRunId ?? null,
        sourceTaskId: input.sourceTaskId ?? null,
        status: `pending`,
        taskId: input.taskId,
      };
      humans.set(row.id, row);

      return row;
    },
    addMessage: async (taskId: string, role: string, content: string, attachments?: unknown[]) => {
      await ready();
      const row: DbTaskMessage = {
        attachments: attachments ?? [],
        content,
        createdAt: now(),
        id: crypto.randomUUID(),
        role,
        taskId,
      };
      messages.set(taskId, [...(messages.get(taskId) ?? []), row]);

      return row;
    },
    answerHuman: async (id: string, answer: Record<string, unknown>) => {
      await ready();
      const row = humans.get(id);
      if (row === undefined) {
        return undefined;
      }
      const next = { ...row, answer, answeredAt: now(), status: `answered` };
      humans.set(id, next);

      return next;
    },
    artifacts: async (taskId: string) => {
      await ready();

      return artifacts.get(taskId) ?? [];
    },
    cancelHumans: async (taskId: string, sourceTaskId?: string) => {
      await ready();
      for (const [id, row] of humans) {
        if (
          row.taskId === taskId &&
          row.status === `pending` &&
          (sourceTaskId === undefined || row.sourceTaskId === sourceTaskId)
        ) {
          humans.set(id, { ...row, answeredAt: now(), status: `cancelled` });
        }
      }
    },
    countOpenChildren: async () => {
      await ready();

      return [...tasks.values()].filter(
        row =>
          row.userId === ownerId &&
          row.parentTaskId !== null &&
          [`paused`, `queued`, `running`, `waiting_human`].includes(row.status),
      ).length;
    },
    create: async (input: {
      autonomy: string;
      directAi?: boolean;
      flowId: string;
      goal: string;
      locale?: `en` | `ru`;
      model?: null | string;
      models?: DbTask[`models`];
      parentRunId?: string;
      parentTaskId?: string;
      projectId?: string;
      rootTaskId?: string;
      status?: string;
      steps?: unknown[];
      title: string;
    }) => {
      await ready();
      const id = crypto.randomUUID();

      const row: DbTask = {
        autonomy: input.autonomy,
        budgetRub: null,
        createdAt: now(),
        currentStepId: null,
        directAi: input.directAi ?? false,
        finishedAt: null,
        flowId: input.flowId,
        goal: input.goal,
        id,
        locale: input.locale ?? null,
        model: input.model ?? null,
        models: input.models ?? null,
        parentRunId: input.parentRunId ?? null,
        parentTaskId: input.parentTaskId ?? null,
        projectId: input.projectId ?? null,
        rootTaskId: input.rootTaskId ?? id,
        spentRub: 0,
        status: input.status ?? `queued`,
        steps: input.steps ?? [],
        title: input.title,
        updatedAt: now(),
        userId: ownerId,
        view: {},
      };
      tasks.set(id, row);

      return row;
    },
    createProject: async ({ localPath, name }: { localPath: string; name: string }) => {
      await ready();
      const row: DbProject = {
        createdAt: now(),
        id: crypto.randomUUID(),
        localPath,
        name,
        updatedAt: now(),
        userId: ownerId,
      };
      projects.set(row.id, row);

      return row;
    },
    events: async (taskId: string) => {
      await ready();

      return events.get(taskId) ?? [];
    },
    find: async (id: string) => {
      await ready();
      const row = tasks.get(id);

      return row?.userId === ownerId ? row : undefined;
    },
    findHuman: async (id: string) => {
      await ready();

      return humans.get(id);
    },
    findProject: async (id: string) => {
      await ready();

      return projects.get(id);
    },
    listBoardUpdates: async (changedTasks: string[]) => {
      await ready();
      const changedRoots = new Set(changedTasks.map(id => tasks.get(id)?.rootTaskId));

      return [...tasks.values()].filter(
        row =>
          row.userId === ownerId &&
          row.parentTaskId === null &&
          (changedRoots.has(row.id) || [`paused`, `queued`, `running`, `waiting_human`].includes(row.status)),
      );
    },
    listChildren: async (parentTaskId: string) => {
      await ready();

      return [...tasks.values()].filter(row => row.userId === ownerId && row.parentTaskId === parentTaskId);
    },
    listHumans: async (taskId: string) => {
      await ready();

      return [...humans.values()].filter(row => row.taskId === taskId);
    },
    listProjects: async () => {
      await ready();

      return [...projects.values()];
    },
    listRoot: async (page?: { before?: { createdAt: Date; id: string }; limit: number }) => {
      await ready();
      const roots = [...tasks.values()].filter(row => row.userId === ownerId && row.parentTaskId === null);
      if (page === undefined) {
        return roots;
      }
      const { before, limit } = page;

      return roots
        .filter(
          row =>
            before === undefined ||
            row.createdAt < before.createdAt ||
            (row.createdAt.getTime() === before.createdAt.getTime() && row.id < before.id),
        )
        .toSorted(
          (left, right) => right.createdAt.getTime() - left.createdAt.getTime() || right.id.localeCompare(left.id),
        )
        .slice(0, limit);
    },
    messages: async (taskId: string) => {
      await ready();

      return messages.get(taskId) ?? [];
    },
    seed: (row: DbTask) => {
      tasks.set(row.id, row);
    },
    update: async (id: string, patch: Partial<DbTask>) => {
      await ready();
      const row = tasks.get(id);
      if (row === undefined) {
        throw new Error(`task not found`);
      }
      const next = { ...row, ...patch, updatedAt: now() };
      tasks.set(id, next);

      return next;
    },
  });

  const api = apiFor(userId);

  const db = {
    tasks: apiFor,
    user: () => ({ settings: { read: async () => ready().then(readSettings) } }),
  } as unknown as Db;

  return { api, db };
};

const emptyStream = async function* emptyStream() {
  await Promise.resolve();
  yield* [];
};

const chatSession = (cost: number, content = `Done`) => ({
  assistant: async () => {
    await Promise.resolve();

    return { content, role: `assistant` as const };
  },
  cost: async () => {
    await Promise.resolve();

    return cost;
  },
  stream: () => [{ stream: emptyStream(), type: `chat` as const }],
});

const ai = {
  chat: () => ({ capabilities: { input: [`text`] }, completions: () => chatSession(0) }),
  image: () => ({
    generate: async () => {
      await Promise.resolve();

      return { bytes: new Uint8Array([1, 2, 3]), cost: 42 };
    },
  }),
  webSearch: () => ({ capabilities: { input: [`text`] }, completions: () => chatSession(42, `Found`) }),
} as unknown as Ai;

const plugin = (run: TaskServerPlugin[`run`]): TaskServerPlugin => ({
  manifest: { description: `Work`, id: `work`, name: `Work`, required: true },
  match: () => 1,
  run,
});

const waitFor = async (check: () => boolean | Promise<boolean>, label: string) => {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (await check()) {
      return;
    }
    await Bun.sleep(15);
  }
  throw new Error(label);
};

const start = (db: Db, run: TaskServerPlugin[`run`], client: Ai = ai) =>
  TaskService({ ai: client, db, plugins: [plugin(run)] });

const mapTasks = (db: Db, map: (api: ReturnType<Db[`tasks`]>) => ReturnType<Db[`tasks`]>): Db =>
  ({
    tasks: (ownerId: string) => map(db.tasks(ownerId)),
    user: (ownerId: string) => db.user(ownerId),
  }) as unknown as Db;

const holdNextSettings = (db: Db) => {
  const entered = Promise.withResolvers<boolean>();
  const gate = Promise.withResolvers<boolean>();
  let armed = false;
  let held = false;

  return {
    arm: () => {
      armed = true;
    },
    db: {
      tasks: (ownerId: string) => db.tasks(ownerId),
      user: (ownerId: string) => ({
        settings: {
          read: async () => {
            if (armed && !held) {
              held = true;
              entered.resolve(true);
              await gate.promise;
            }

            return db.user(ownerId).settings.read();
          },
        },
      }),
    } as unknown as Db,
    entered: entered.promise,
    release: () => {
      gate.resolve(true);
    },
  };
};

const haltTask = async (service: TaskService, taskId: string, action: `pause` | `stop`) => {
  if (action === `stop`) {
    await service.stopTask(userId, taskId);

    return;
  }
  await service.pauseTask(userId, taskId);
};

const billed = (db: Db, plugins: readonly TaskServerPlugin[], client: Ai, charges: number[]) =>
  TaskService({
    ai: client,
    billing: {
      blocked: async () => {
        await Promise.resolve();

        return false;
      },
      debit: async (_ownerId, costRub) => {
        await Promise.resolve();
        charges.push(costRub);
      },
    },
    db,
    plugins,
  });

const delegatedNode = (result: Awaited<ReturnType<TaskPluginContext[`delegate`]>>) =>
  result !== undefined && !(`error` in result) ? result : undefined;

const delegateError = (result: Awaited<ReturnType<TaskPluginContext[`delegate`]>>) =>
  result !== undefined && `error` in result ? result.error : undefined;

const taskRow = (id: string, patch: Partial<DbTask> = {}): DbTask => ({
  autonomy: `manual`,
  budgetRub: null,
  createdAt: now(),
  currentStepId: `work`,
  directAi: false,
  finishedAt: null,
  flowId: `work`,
  goal: id,
  id,
  locale: null,
  model: null,
  models: null,
  parentRunId: patch.parentTaskId ?? null,
  parentTaskId: null,
  projectId: null,
  rootTaskId: patch.rootTaskId ?? id,
  spentRub: 0,
  status: `done`,
  steps: [{ id: `work`, status: `done`, title: `Work` }],
  title: id,
  updatedAt: now(),
  userId,
  view: { kind: `text`, title: `Done` },
  ...patch,
});

describe(`pauseTask`, () => {
  it(`keeps a task paused when the start checks finish late`, async () => {
    const memory = memoryDb();
    const checking = Promise.withResolvers<boolean>();
    const checked = Promise.withResolvers<boolean>();
    const run = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);

    const service = TaskService({
      ai,
      billing: {
        blocked: async () => {
          checking.resolve(true);

          return checked.promise;
        },
        debit: vi.fn(),
      },
      db: memory.db,
      plugins: [plugin(run)],
    });

    const task = await service.createTask(userId, { goal: `Review changes`, pluginId: `work` });
    await checking.promise;
    await service.pauseTask(userId, task.id);
    checked.resolve(false);
    await Bun.sleep(40);
    const stored = await service.getTask(userId, task.id);

    expect(stored?.status).toBe(`paused`);
    expect(run).not.toHaveBeenCalled();
  });

  it(`pauses the tree and ignores a late plugin completion`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      await context.setView({ kind: `progress`, title: `Working` });
      await gate.promise;
      await context.setView({ kind: `text`, title: `Late` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Hold`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await Bun.sleep(40);
    const paused = await service.getTask(userId, created.id);

    expect(paused?.status).toBe(`paused`);
    expect(paused?.view.title).toBe(`Пауза`);
  });

  it(`does not overwrite pause while recording a run failure`, async () => {
    const memory = memoryDb();
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();

    const db = mapTasks(memory.db, api => ({
      ...api,
      addMessage: async (taskId: string, role: string, content: string, attachments?: unknown[]) => {
        if (role === `assistant` && content === `boom`) {
          entered.resolve(true);
          await gate.promise;
        }

        return api.addMessage(taskId, role, content, attachments);
      },
    }));

    const service = start(db, async () => {
      await Promise.resolve();
      throw new Error(`boom`);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Pause fail`, pluginId: `work` });
    await entered.promise;
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await Bun.sleep(40);

    expect((await service.getTask(userId, created.id))?.status).toBe(`paused`);
  });

  it(`cascades pause to a running child`, async () => {
    const memory = memoryDb();
    const childGate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        await childGate.promise;

        return;
      }
      await context.delegate({ goal: `Child hold`, title: `Kid` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => ((await service.getTask(userId, created.id))?.children.length ?? 0) > 0, `child`);
    await service.pauseTask(userId, created.id);
    childGate.resolve(true);
    const paused = await service.getTask(userId, created.id);

    expect(paused?.status).toBe(`paused`);
    expect(paused?.children[0]?.status).toBe(`paused`);
  });

  it(`does not rewrite a finished task`, async () => {
    const memory = memoryDb();
    memory.api.seed(taskRow(`done-pause`));
    const service = start(memory.db, async () => {
      await Promise.resolve();
    });
    await service.pauseTask(userId, `done-pause`);

    expect((await service.getTask(userId, `done-pause`))?.status).toBe(`done`);
  });

  it(`keeps pause when a late overspend is recorded`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      await gate.promise;
      await context.recordCost(50);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Hold`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42 });
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await waitFor(async () => (await memory.api.find(created.id))?.spentRub === 50, `spent`);
    await Bun.sleep(40);

    expect((await service.getTask(userId, created.id))?.status).toBe(`paused`);
    expect((await service.getTask(userId, created.id))?.spentRub).toBe(50);
    await service.resumeTask(userId, created.id);
    expect((await service.getTask(userId, created.id))?.status).toBe(`failed`);
  });
});

describe(`resumeTask`, () => {
  it(`does not let a previous run finish the resumed task`, async () => {
    const memory = memoryDb();
    const first = Promise.withResolvers<boolean>();
    const second = Promise.withResolvers<boolean>();
    let runs = 0;

    const service = start(memory.db, async context => {
      runs += 1;
      if (runs === 1) {
        await first.promise;

        return;
      }
      await second.promise;
      await context.setView({ kind: `text`, title: `Second` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Hold`, pluginId: `work` });
    await waitFor(() => runs === 1, `first run`);
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => runs === 2, `second run`);
    first.resolve(true);
    await Bun.sleep(40);
    const resumed = await service.getTask(userId, created.id);

    expect(resumed?.status).toBe(`running`);
    second.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
  });

  it(`does not let a stale failure overwrite a resumed epoch`, async () => {
    const memory = memoryDb();
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();
    const second = Promise.withResolvers<boolean>();
    let runs = 0;

    const db = mapTasks(memory.db, api => ({
      ...api,
      addMessage: async (taskId: string, role: string, content: string, attachments?: unknown[]) => {
        if (role === `assistant` && content === `boom`) {
          entered.resolve(true);
          await gate.promise;
        }

        return api.addMessage(taskId, role, content, attachments);
      },
    }));

    const service = start(db, async () => {
      runs += 1;
      if (runs === 1) {
        throw new Error(`boom`);
      }
      await second.promise;
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Resume fail`, pluginId: `work` });
    await entered.promise;
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => runs === 2, `second run`);
    gate.resolve(true);
    await Bun.sleep(40);

    expect((await service.getTask(userId, created.id))?.status).toBe(`running`);
    second.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
  });

  it(`resumes paused children together with the parent`, async () => {
    const memory = memoryDb();
    const childGate = Promise.withResolvers<boolean>();
    let childRuns = 0;

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        childRuns += 1;
        await childGate.promise;

        return;
      }
      await context.delegate({ goal: `Child hold`, title: `Kid` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(() => childRuns === 1, `child start`);
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => childRuns >= 2, `child resume`);
    const resumed = await service.getTask(userId, created.id);

    expect(resumed?.children[0]?.status).toBe(`running`);
    childGate.resolve(true);
  });

  it(`does not restart a budget failure while spend still meets the budget`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`budget-failed`, {
        budgetRub: 42,
        finishedAt: now(),
        spentRub: 42,
        status: `failed`,
        view: { kind: `text`, text: `Бюджет задачи исчерпан`, title: `Ошибка` },
      }),
    );
    let ran = false;

    const service = start(memory.db, async () => {
      await Promise.resolve();
      ran = true;
    });
    await service.listBoard(userId);
    await service.resumeTask(userId, `budget-failed`);
    await Bun.sleep(40);

    expect(ran).toBe(false);
    expect((await service.getTask(userId, `budget-failed`))?.status).toBe(`failed`);
  });
});

describe(`stopTask`, () => {
  it(`cancels the parent and children and ignores a late answer`, async () => {
    const memory = memoryDb();
    const asked = Promise.withResolvers<string>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        asked.resolve(await context.askHuman(`Need a choice?`));

        return;
      }
      await context.delegate({ goal: `Ask`, title: `Kid` });
    });

    const created = await service.createTask(userId, { autonomy: `collaborative`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => ((await service.getTask(userId, created.id))?.humans.length ?? 0) > 0, `question`);
    const requestId = (await service.getTask(userId, created.id))?.humans[0]?.id ?? ``;
    await service.stopTask(userId, created.id);
    await expect(service.answerHuman(userId, requestId, { answer: `Blue` })).rejects.toThrow(`human request not found`);
    const stopped = await service.getTask(userId, created.id);

    expect(stopped?.status).toBe(`cancelled`);
    expect(stopped?.children[0]?.status).toBe(`cancelled`);
    await expect(asked.promise).resolves.toBe(JSON.stringify({ cancelled: true }));
  });

  it(`does not rewrite a finished task`, async () => {
    const memory = memoryDb();
    memory.api.seed(taskRow(`done-stop`));
    const service = start(memory.db, async () => {
      await Promise.resolve();
    });
    await service.stopTask(userId, `done-stop`);

    expect((await service.getTask(userId, `done-stop`))?.status).toBe(`done`);
  });
});

describe(`answerHuman`, () => {
  it(`cancels only the hosted question of the stopped child`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task !== undefined && task.parentTaskId !== null) {
        await context.askHuman(task.title);

        return;
      }
      await Promise.all([context.delegate({ goal: `first` }), context.delegate({ goal: `second` })]);
    });

    const task = await service.createTask(userId, { autonomy: `manual`, goal: `Ask twice`, pluginId: `work` });
    await waitFor(async () => {
      const root = await service.getTask(userId, task.id);

      return root?.children.filter(child => child.status === `waiting_human`).length === 2;
    }, `both questions`);
    const root = await service.getTask(userId, task.id);
    const [first, second] = root?.children ?? [];
    await service.stopTask(userId, first?.id ?? ``);
    const pending = (await service.getTask(userId, task.id))?.humans.filter(human => human.status === `pending`);

    expect(pending?.map(human => human.sourceTaskId)).toStrictEqual([second?.id]);
    await service.answerHuman(userId, pending?.[0]?.id ?? ``, { answer: `Yes` });
    await waitFor(async () => (await service.getTask(userId, task.id))?.status === `done`, `parent finished`);
  });

  it(`hosts a child question on the root and resumes the child`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async (context: TaskPluginContext) => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        const answer = await context.askHuman(`Which style?`);
        await context.setView({ kind: `text`, text: answer, title: `Answered` });

        return;
      }
      await context.delegate({ goal: `Ask style`, title: `Kid` });
    });

    const created = await service.createTask(userId, { autonomy: `collaborative`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `waiting_human`, `waiting`);
    const waiting = await service.getTask(userId, created.id);
    const request = waiting?.humans.find(human => human.status === `pending`);

    expect(waiting?.status).toBe(`waiting_human`);
    expect(request?.sourceTaskId).toBe(waiting?.children[0]?.id);
    expect(request?.taskId).toBe(created.id);
    await service.answerHuman(userId, request?.id ?? ``, { answer: `Ink` });
    await waitFor(
      async () => (await service.getTask(userId, created.id))?.children[0]?.status === `done`,
      `child done`,
    );
    const finished = await service.getTask(userId, created.id);

    expect(finished?.children[0]?.view.title).toBe(`Answered`);
  });
});

describe(`askHuman`, () => {
  it(`does not ask the user in auto mode`, async () => {
    const memory = memoryDb();
    const answered = Promise.withResolvers<string>();

    const service = start(memory.db, async context => {
      answered.resolve(await context.askHuman(`Which style?`));
    });

    const created = await service.createTask(userId, { autonomy: `auto`, goal: `Auto`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const finished = await service.getTask(userId, created.id);

    await expect(answered.promise).resolves.toContain(`Автономный режим`);
    expect(finished?.humans).toHaveLength(0);
    expect(finished?.status).toBe(`done`);
  });
});

describe(`recordCost`, () => {
  it(`adds child spend to every ancestor`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        await context.recordCost(42);

        return;
      }
      await context.delegate({ goal: `Cost`, title: `Kid` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.spentRub).toBe(42);
    expect(tree?.children[0]?.spentRub).toBe(42);
  });

  it(`debits the recorded cost once when a child spend is rolled up`, async () => {
    const memory = memoryDb();
    const charges: number[] = [];

    const service = TaskService({
      ai,
      billing: {
        blocked: async () => {
          await Promise.resolve();

          return false;
        },
        debit: async (_ownerId, costRub) => {
          await Promise.resolve();
          charges.push(costRub);
        },
      },
      db: memory.db,
      plugins: [
        plugin(async context => {
          const task = await context.getTask();
          if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
            await context.recordCost(42);

            return;
          }
          await context.delegate({ goal: `Cost`, title: `Kid` });
        }),
      ],
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.spentRub).toBe(42);
    expect(tree?.children[0]?.spentRub).toBe(42);
    expect(charges).toStrictEqual([42]);
  });

  it(`finishes when spend lands exactly on the budget`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      await gate.promise;
      await context.recordCost(42);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Exact finish`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const finished = await service.getTask(userId, created.id);

    expect(finished?.status).toBe(`done`);
    expect(finished?.spentRub).toBe(42);
  });

  it(`lets an exact budget finish and blocks the next paid call`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();
    let blocked = false;

    const service = start(memory.db, async context => {
      await gate.promise;
      await context.recordCost(42);
      try {
        await context.generateImage({ prompt: `After budget` });
      } catch (error) {
        blocked = error instanceof Error && error.message === `Бюджет задачи исчерпан`;
      }
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Exact`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);

    expect(blocked).toBe(true);
    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
    expect((await service.getTask(userId, created.id))?.view.text).toBe(`Бюджет задачи исчерпан`);
  });

  it(`records overspend and fails without dropping the extra cost`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      await gate.promise;
      await context.recordCost(50);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Over`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);
    const failed = await service.getTask(userId, created.id);

    expect(failed?.spentRub).toBe(50);
    expect(failed?.view.text).toBe(`Бюджет задачи исчерпан`);
  });

  it(`fails the parent when a child exceeds the ancestor budget`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        await gate.promise;
        await context.recordCost(50);

        return;
      }
      await context.delegate({ goal: `Cost`, title: `Kid` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => ((await service.getTask(userId, created.id))?.children.length ?? 0) > 0, `child`);
    await memory.api.update(created.id, { budgetRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.spentRub).toBe(50);
    expect(tree?.children[0]?.spentRub).toBe(50);
    expect(tree?.view.text).toBe(`Бюджет задачи исчерпан`);
  });

  it(`counts concurrent child spend against the shared tree budget`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        await gate.promise;
        await context.recordCost(30);

        return;
      }
      await Promise.all([context.delegate({ goal: `A`, title: `A` }), context.delegate({ goal: `B`, title: `B` })]);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => ((await service.getTask(userId, created.id))?.children.length ?? 0) === 2, `children`);
    await memory.api.update(created.id, { budgetRub: 50 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.spentRub).toBe(60);
    expect(tree?.children.map(child => child.spentRub).toSorted((left, right) => left - right)).toStrictEqual([30, 30]);
  });

  it(`records the next cost after a rejected write`, async () => {
    const memory = memoryDb();
    let fails = 1;

    const db = mapTasks(memory.db, api => ({
      ...api,
      addCost: async (id: string, amount: number) => {
        if (fails > 0) {
          fails -= 1;
          throw new Error(`cost failed`);
        }

        return api.addCost(id, amount);
      },
    }));

    const service = start(db, async context => {
      try {
        await context.recordCost(10);
      } catch {
        await context.recordCost(42);
      }
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Cost retry`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
  });
});

describe(`sendMessage`, () => {
  it(`delivers a clarification sent before agent startup exactly once`, async () => {
    const memory = memoryDb();
    const ready = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();
    const completions = vi.fn(() => chatSession(0));
    const client = { ...ai, chat: () => ({ capabilities: { input: [`text`] }, completions }) } as unknown as Ai;

    const service = start(
      memory.db,
      async context => {
        ready.resolve(true);
        await gate.promise;
        await context.runAgent({ systemPrompt: [[`role`, `Work`]] });
      },
      client,
    );

    const task = await service.createTask(userId, { goal: `First` });
    await ready.promise;
    await service.sendMessage(userId, task.id, `Second`);
    gate.resolve(true);
    await waitFor(async () => (await memory.api.find(task.id))?.status === `done`, `done`);

    expect(completions).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        messages: [
          expect.objectContaining({ role: `system` }),
          { content: `First`, role: `user` },
          { content: `Second`, role: `user` },
        ],
      }),
    );
  });

  it(`makes the previous structured output available after progress replaces the view`, async () => {
    const memory = memoryDb();
    const view = { data: { items: [`One`] }, kind: `custom` };
    const previous = Promise.withResolvers<unknown>();

    const service = start(memory.db, async context => {
      if ((await context.getTask())?.goal === `Second`) {
        previous.resolve(context.previousResult);
      }
      await context.setView(view);
    });

    const created = await service.createTask(userId, { goal: `First`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `first done`);
    await service.sendMessage(userId, created.id, `Second`);

    await expect(previous.promise).resolves.toStrictEqual(view);
  });

  it(`runs a finished non-chat task again when chat is unavailable`, async () => {
    const memory = memoryDb();
    let runs = 0;

    const chat = vi.fn(() => {
      throw new Error(`Chat is unavailable`);
    });

    const service = start(
      memory.db,
      async () => {
        await Promise.resolve();
        runs += 1;
      },
      { ...ai, chat },
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `First`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `first done`);
    await service.sendMessage(userId, created.id, `Second`);
    await waitFor(() => runs === 2, `second run`);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `second done`);

    expect(runs).toBe(2);
    expect(chat).not.toHaveBeenCalled();
  });
});

describe(`listBoard`, () => {
  it(`continues from the same creation cursor after inserts and live updates`, async () => {
    const memory = memoryDb();
    const taskCount = 41;
    for (let index = 0; index < taskCount; index += 1) {
      memory.api.seed(taskRow(`task-${index}`, { createdAt: new Date(index) }));
    }
    const service = start(memory.db, vi.fn());
    const first = await service.listBoard(userId);
    expect(first.tasks).toHaveLength(40);
    expect(first.next?.id).toBe(`task-1`);

    memory.api.seed(taskRow(`new-task`, { createdAt: new Date(taskCount) }));
    await memory.api.update(`task-0`, { title: `Updated title` });
    const refreshed = await service.listBoard(userId, { changed: [`task-0`] });
    expect(refreshed.tasks.find(task => task.id === `task-0`)?.title).toBe(`Updated title`);
    const older = await service.listBoard(userId, { before: first.next });

    expect(older.tasks.map(task => task.id)).toStrictEqual([`task-0`]);
    expect(older.next).toBeUndefined();
  });

  it(`recovers a running task after a new service starts`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`recover-1`, {
        goal: `Recover me`,
        status: `running`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        title: `Recover me`,
        view: { kind: `progress`, title: `Working` },
      }),
    );
    let recovered = false;

    const service = start(memory.db, async () => {
      await Promise.resolve();
      recovered = true;
    });
    await service.listBoard(userId);
    await waitFor(() => recovered, `recovered`);
    await waitFor(async () => (await service.getTask(userId, `recover-1`))?.status === `done`, `done`);

    expect(recovered).toBe(true);
    expect((await service.getTask(userId, `recover-1`))?.status).toBe(`done`);
  });

  it(`does not recover a paused task`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`paused-1`, {
        goal: `Stay paused`,
        status: `paused`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        title: `Stay paused`,
        view: { kind: `progress`, title: `Пауза` },
      }),
    );
    let ran = false;

    const service = start(memory.db, async () => {
      await Promise.resolve();
      ran = true;
    });

    const { tasks: listed } = await service.listBoard(userId);
    await Bun.sleep(40);

    expect(listed[0]?.status).toBe(`paused`);
    expect(ran).toBe(false);
  });

  it(`keeps waiting_human when a hosted child question is still pending`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`root-1`, {
        autonomy: `collaborative`,
        goal: `Parent`,
        status: `waiting_human`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        title: `Parent`,
        view: { kind: `question`, title: `Нужен ответ субагента` },
      }),
    );
    memory.api.seed(
      taskRow(`child-1`, {
        autonomy: `collaborative`,
        goal: `Child`,
        parentTaskId: `root-1`,
        rootTaskId: `root-1`,
        status: `waiting_human`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        title: `Kid`,
        view: { kind: `question`, title: `Нужен ответ` },
      }),
    );
    await memory.api.addHuman({
      question: `Which style?`,
      sourceRunId: `child-1`,
      sourceTaskId: `child-1`,
      taskId: `root-1`,
    });
    let ran = false;

    const service = start(memory.db, async () => {
      await Promise.resolve();
      ran = true;
    });

    const { tasks: listed } = await service.listBoard(userId);
    await Bun.sleep(40);

    expect(listed[0]?.status).toBe(`waiting_human`);
    expect(ran).toBe(false);
  });

  it(`fails a recovered task whose budget is already spent and does not rerun it`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`budget-recover`, {
        budgetRub: 42,
        spentRub: 42,
        status: `running`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        view: { kind: `progress`, title: `Working` },
      }),
    );
    let ran = false;

    const service = start(memory.db, async () => {
      await Promise.resolve();
      ran = true;
    });
    await service.listBoard(userId);
    await waitFor(async () => (await service.getTask(userId, `budget-recover`))?.status === `failed`, `failed`);
    await Bun.sleep(40);

    expect(ran).toBe(false);
    expect((await service.getTask(userId, `budget-recover`))?.view.text).toBe(`Бюджет задачи исчерпан`);
  });

  it(`makes parallel get and list wait for the same recovery`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`recover-parallel`, {
        finishedAt: null,
        status: `running`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        view: { kind: `progress`, title: `Working` },
      }),
    );
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();

    const db = mapTasks(memory.db, api => ({
      ...api,
      listRoot: async () => {
        entered.resolve(true);
        await gate.promise;

        return api.listRoot();
      },
    }));

    let runs = 0;

    const service = start(db, async () => {
      await Promise.resolve();
      runs += 1;
    });

    const listed = service.listBoard(userId);
    await entered.promise;
    let getSettled = false;

    const loaded = service.getTask(userId, `recover-parallel`).then(node => {
      getSettled = true;

      return node;
    });
    await Promise.resolve();
    await Promise.resolve();

    expect(getSettled).toBe(false);
    expect(runs).toBe(0);
    gate.resolve(true);
    await Promise.all([listed, loaded]);
    await waitFor(() => runs === 1, `recovered once`);
    await Bun.sleep(40);

    expect(runs).toBe(1);
    expect((await service.getTask(userId, `recover-parallel`))?.id).toBe(`recover-parallel`);
  });

  it(`retries recovery after the first list fails`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`recover-retry`, {
        finishedAt: null,
        status: `running`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        view: { kind: `progress`, title: `Working` },
      }),
    );
    let fails = 1;

    const db = mapTasks(memory.db, api => ({
      ...api,
      listRoot: async () => {
        if (fails > 0) {
          fails -= 1;
          throw new Error(`list failed`);
        }

        return api.listRoot();
      },
    }));

    let runs = 0;

    const service = start(db, async () => {
      await Promise.resolve();
      runs += 1;
    });

    await expect(service.listBoard(userId)).rejects.toThrow(`list failed`);
    await service.listBoard(userId);
    await waitFor(() => runs === 1, `retried`);

    expect(runs).toBe(1);
  });

  it(`retries a lost failed status without rerunning the plugin`, async () => {
    const memory = memoryDb();
    let storeDown = true;
    let runs = 0;

    const db = mapTasks(memory.db, api => ({
      ...api,
      update: async (id: string, patch: Partial<DbTask>) => {
        if (patch.status === `failed` && storeDown) {
          throw new Error(`store down`);
        }

        return api.update(id, patch);
      },
    }));

    const events: { payload: Record<string, unknown> }[] = [];

    const service = start(db, async context => {
      runs += 1;
      await context.recordCost(42);
      throw new Error(`boom`);
    });
    service.subscribe((_ownerId, event) => {
      events.push({ payload: event.payload });
    });
    await service.listBoard(userId);
    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Store down`, pluginId: `work` });
    await waitFor(() => events.some(event => event.payload[`reason`] === `status.persist.failed`), `diagnosed`);
    await waitFor(() => runs === 1, `ran once`);
    storeDown = false;
    await service.listBoard(userId);
    await waitFor(async () => (await memory.api.find(created.id))?.status === `failed`, `failed`);
    await service.getTask(userId, created.id);
    await Bun.sleep(40);

    expect(runs).toBe(1);
    expect((await memory.api.find(created.id))?.spentRub).toBe(42);
    expect((await memory.api.find(created.id))?.status).toBe(`failed`);
  });

  it(`does not overwrite pause while a lost failed status is retried`, async () => {
    const memory = memoryDb();
    let storeDown = true;
    let runs = 0;

    const db = mapTasks(memory.db, api => ({
      ...api,
      update: async (id: string, patch: Partial<DbTask>) => {
        if (patch.status === `failed` && storeDown) {
          throw new Error(`store down`);
        }

        return api.update(id, patch);
      },
    }));

    const events: { payload: Record<string, unknown> }[] = [];

    const service = start(db, async context => {
      runs += 1;
      await context.recordCost(42);
      throw new Error(`boom`);
    });
    service.subscribe((_ownerId, event) => {
      events.push({ payload: event.payload });
    });
    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Pause lost`, pluginId: `work` });
    await waitFor(() => events.some(event => event.payload[`reason`] === `status.persist.failed`), `diagnosed`);
    await service.pauseTask(userId, created.id);
    storeDown = false;
    await service.listBoard(userId);
    await Bun.sleep(40);

    expect(runs).toBe(1);
    expect((await memory.api.find(created.id))?.status).toBe(`paused`);
  });

  it(`resumes waiting_human after the answer is stored and no question stays pending`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`answered-wait`, {
        finishedAt: null,
        status: `waiting_human`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        view: { kind: `question`, title: `Нужен ответ` },
      }),
    );
    const human = await memory.api.addHuman({ question: `Continue?`, taskId: `answered-wait` });
    await memory.api.answerHuman(human.id, { answer: `Yes` });
    let runs = 0;

    const service = start(memory.db, async () => {
      await Promise.resolve();
      runs += 1;
    });
    await service.listBoard(userId);
    await waitFor(() => runs === 1, `resumed`);
    await waitFor(async () => (await service.getTask(userId, `answered-wait`))?.status === `done`, `done`);
    await service.listBoard(userId);
    await Bun.sleep(40);

    expect(runs).toBe(1);
  });

  it(`resumes a hosted child question after the answer is stored`, async () => {
    const memory = memoryDb();
    memory.api.seed(
      taskRow(`root-wait`, {
        finishedAt: null,
        status: `waiting_human`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        view: { kind: `question`, title: `Нужен ответ субагента` },
      }),
    );
    memory.api.seed(
      taskRow(`child-wait`, {
        finishedAt: null,
        parentRunId: `root-wait`,
        parentTaskId: `root-wait`,
        rootTaskId: `root-wait`,
        status: `waiting_human`,
        steps: [{ id: `work`, status: `running`, title: `Work` }],
        view: { kind: `question`, title: `Нужен ответ` },
      }),
    );
    const human = await memory.api.addHuman({
      question: `Which style?`,
      sourceRunId: `child-wait`,
      sourceTaskId: `child-wait`,
      taskId: `root-wait`,
    });
    await memory.api.answerHuman(human.id, { answer: `Paper` });
    const ran: string[] = [];

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      ran.push(task?.id ?? ``);
      await Promise.resolve();
    });
    await service.listBoard(userId);
    await waitFor(() => ran.includes(`child-wait`), `child resumed`);
    await waitFor(async () => (await memory.api.find(`child-wait`))?.status === `done`, `child done`);
    await waitFor(async () => (await memory.api.find(`root-wait`))?.status === `done`, `root done`);
    await service.listBoard(userId);
    await Bun.sleep(40);

    expect(ran.filter(id => id === `child-wait`)).toHaveLength(1);
    expect(ran.filter(id => id === `root-wait`)).toHaveLength(1);
  });
});

describe(`createTask`, () => {
  it(`keeps stored local projects unavailable outside local mode, including on recovery`, async () => {
    const memory = memoryDb();
    const project = await memory.api.createProject({ localPath: tmpdir(), name: `Folder` });
    memory.api.seed(taskRow(`local`, { projectId: project.id, status: `queued` }));
    const run = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const service = start(memory.db, run);

    await expect(service.listProjects(userId)).resolves.toStrictEqual([]);
    await expect(service.createTask(userId, { goal: `Review`, projectId: project.id })).rejects.toThrow(
      `Локальные проекты доступны только в локальном режиме Snappy`,
    );
    await service.listBoard(userId);
    await waitFor(async () => (await memory.api.find(`local`))?.status === `failed`, `local project blocked`);
    expect(run).not.toHaveBeenCalled();
  });

  it(`keeps a custom view and does not complete untouched branches`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async context => {
      const current = await context.getTask();
      if (current?.steps.length !== 0) {
        throw new Error(`unexpected default steps`);
      }
      await context.setSteps([
        { id: `route`, status: `skipped`, title: `Optional` },
        { id: `alternate`, status: `pending`, title: `Alternate` },
      ]);
      await context.setView({ data: { page: 2 }, kind: `album` });
    });

    const created = await service.createTask(userId, { autonomy: `auto`, goal: `Create`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const result = await service.getTask(userId, created.id);
    expect(result?.view).toStrictEqual({ data: { page: 2 }, kind: `album` });
    expect(result?.steps.map(step => step.status)).toStrictEqual([`skipped`, `pending`]);
    expect(result?.currentStepId).toBeNull();
  });

  it(`transcribes with the speech model and records the cost before running the task`, async () => {
    const memory = memoryDb();
    const charges: number[] = [];

    const transcribe = vi
      .fn<() => Promise<{ cost: number; text: string }>>()
      .mockResolvedValue({ cost: 1, text: `Discussed the plan` });

    const speech = vi.fn((name: string) => ({ name, transcribe }));
    const client = { ...ai, speech } as unknown as Ai;
    const run = vi.fn<() => Promise<void>>().mockResolvedValue(undefined);
    const service = billed(memory.db, [plugin(run)], client, charges);

    const task = await service.createTask(userId, {
      attachments: [{ dataUrl: `data:audio/wav;base64,AQID`, mime: `audio/wav`, name: `notes.wav`, size: 3 }],
      goal: `Summarize`,
      pluginId: `work`,
    });
    await waitFor(async () => (await service.getTask(userId, task.id))?.status === `done`, `done`);
    const updated = await service.getTask(userId, task.id);

    expect(speech).toHaveBeenCalledTimes(1);
    expect(transcribe).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledTimes(1);
    const attachment = updated?.messages[0]?.attachments[0];
    expect(attachment).toMatchObject({ text: `Discussed the plan` });
    expect(attachment).toMatchObject({ dataUrl: undefined });
    expect(charges).toStrictEqual([1]);
  });

  it(`inherits direct AI Tunnel mode for child tasks when settings change during a run`, async () => {
    let direct = true;
    const memory = memoryDb(() => ({ ...settings, aiTunnelDirect: direct, aiTunnelKey: ` synthetic-key ` }));
    const blocked = vi.fn<() => Promise<boolean>>().mockResolvedValue(true);
    const debit = vi.fn();
    const search = vi.fn(() => ({ completions: () => chatSession(42, `Found`) }));
    const aiForKey = vi.fn(() => ({ ...ai, webSearch: search }) as unknown as Ai);

    const service = TaskService({
      ai,
      aiForKey,
      billing: { blocked, debit },
      db: memory.db,
      plugins: [
        plugin(async context => {
          const task = await context.getTask();
          if (task !== undefined && task.parentTaskId !== null) {
            await context.webSearch(`test query`);

            return;
          }
          direct = false;
          await context.delegate({ goal: `Search` });
        }),
      ],
    });

    const task = await service.createTask(userId, { goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, task.id))?.status === `done`, `done`);
    const result = await service.getTask(userId, task.id);

    expect(aiForKey).toHaveBeenCalledWith(`synthetic-key`);
    expect(search).toHaveBeenCalledTimes(1);
    expect(blocked).not.toHaveBeenCalled();
    expect(debit).not.toHaveBeenCalled();
    expect(result?.children[0]?.status).toBe(`done`);
    expect(result?.spentRub).toBe(42);
  });

  it(`does not switch a recovered direct-mode task to balance billing when its key is missing`, async () => {
    const memory = memoryDb();
    memory.api.seed(taskRow(`direct-task`, { directAi: true, locale: `en`, status: `queued` }));
    const blocked = vi.fn<() => Promise<boolean>>().mockResolvedValue(false);
    const debit = vi.fn();
    const aiForKey = vi.fn(() => ai);

    const service = TaskService({
      ai,
      aiForKey,
      billing: { blocked, debit },
      db: memory.db,
      plugins: [
        plugin(async context => {
          await context.webSearch(`test query`);
        }),
      ],
    });

    await waitFor(async () => (await service.getTask(userId, `direct-task`))?.status === `failed`, `failed`);
    const result = await service.getTask(userId, `direct-task`);

    expect(result?.view.text).toContain(`Add your AI Tunnel key`);
    expect(aiForKey).not.toHaveBeenCalled();
    expect(blocked).not.toHaveBeenCalled();
    expect(debit).not.toHaveBeenCalled();
  });

  it(`uses the proxy balance for a new task when direct mode has an empty key`, async () => {
    const memory = memoryDb(() => ({ ...settings, aiTunnelDirect: true, aiTunnelKey: ` ` }));
    const blocked = vi.fn<() => Promise<boolean>>().mockResolvedValue(false);
    const debit = vi.fn();
    const aiForKey = vi.fn(() => ai);

    const service = TaskService({
      ai,
      aiForKey,
      billing: { blocked, debit },
      db: memory.db,
      plugins: [
        plugin(async context => {
          await context.webSearch(`test query`);
        }),
      ],
    });

    const task = await service.createTask(userId, { goal: `Search`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, task.id))?.status === `done`, `done`);

    expect(aiForKey).not.toHaveBeenCalled();
    expect(blocked).toHaveBeenCalledWith(userId);
    expect(debit).toHaveBeenCalledExactlyOnceWith(userId, 42);
  });

  it(`leaves budget unset`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async () => {
      await Promise.resolve();
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `No budget`, pluginId: `work` });

    expect(created.budgetRub).toBeNull();
  });

  it(`stores the resolved model snapshot on the task row`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async () => {
      await Promise.resolve();
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Snapshot`, pluginId: `work` });
    const row = await memory.api.find(created.id);

    expect(row?.models).toStrictEqual(created.models);
    expect(row?.models?.[`chat`]).toBe(created.models.chat);
    expect(created.models.chat).toBeDefined();
  });

  it(`starts a task once when create and recover overlap`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();
    let runs = 0;

    const service = start(memory.db, async () => {
      runs += 1;
      await gate.promise;
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Once`, pluginId: `work` });
    await Promise.all([
      service.getTask(userId, created.id),
      service.listBoard(userId),
      service.getTask(userId, created.id),
    ]);
    await waitFor(() => runs >= 1, `started`);
    await Bun.sleep(40);

    expect(runs).toBe(1);
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
  });

  it(`does not leak a rejection when the worker fails to persist an error`, async () => {
    const memory = memoryDb();
    const leaked: unknown[] = [];

    const onUnhandled = (reason: unknown) => {
      leaked.push(reason);
    };
    process.on(`unhandledRejection`, onUnhandled);
    let persistFailed = false;

    const db = mapTasks(memory.db, api => ({
      ...api,
      addMessage: async (taskId: string, role: string, content: string, attachments?: unknown[]) => {
        if (role === `assistant` && content === `boom`) {
          persistFailed = true;
          throw new Error(`persist failed`);
        }

        return api.addMessage(taskId, role, content, attachments);
      },
    }));

    const service = start(db, async () => {
      await Promise.resolve();
      throw new Error(`boom`);
    });

    const assertFailedWithoutLeak = async () => {
      const created = await service.createTask(userId, { autonomy: `manual`, goal: `Crash`, pluginId: `work` });
      await waitFor(() => persistFailed, `persist failed`);
      await waitFor(async () => (await memory.api.find(created.id))?.status === `failed`, `failed`);
      await Promise.resolve();
      await Promise.resolve();

      expect(leaked).toStrictEqual([]);
      expect((await memory.api.find(created.id))?.status).toBe(`failed`);
    };
    try {
      await assertFailedWithoutLeak();
    } finally {
      process.off(`unhandledRejection`, onUnhandled);
    }
  });

  it(`retries a single status write without running the plugin again`, async () => {
    const memory = memoryDb();
    let fails = 1;
    let runs = 0;

    const db = mapTasks(memory.db, api => ({
      ...api,
      update: async (id: string, patch: Partial<DbTask>) => {
        if (patch.status === `failed` && fails > 0) {
          fails -= 1;
          throw new Error(`status failed`);
        }

        return api.update(id, patch);
      },
    }));

    const service = start(db, async context => {
      runs += 1;
      await context.recordCost(42);
      throw new Error(`boom`);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Retry status`, pluginId: `work` });
    await waitFor(async () => (await memory.api.find(created.id))?.status === `failed`, `failed`);
    await Bun.sleep(40);

    expect(runs).toBe(1);
    expect((await memory.api.find(created.id))?.spentRub).toBe(42);
    expect((await service.getTask(userId, created.id))?.status).toBe(`failed`);
  });

  it(`reports a lost failure status after storage stays unavailable`, async () => {
    const memory = memoryDb();
    let runs = 0;
    let failedWrites = 0;
    const events: { payload: Record<string, unknown>; type: string }[] = [];

    const db = mapTasks(memory.db, api => ({
      ...api,
      update: async (id: string, patch: Partial<DbTask>) => {
        if (patch.status === `failed`) {
          failedWrites += 1;
          throw new Error(`store down`);
        }

        return api.update(id, patch);
      },
    }));

    const service = start(db, async context => {
      runs += 1;
      await context.recordCost(42);
      throw new Error(`boom`);
    });
    service.subscribe((_ownerId, event) => {
      events.push({ payload: event.payload, type: event.type });
    });
    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Store down`, pluginId: `work` });
    await waitFor(() => events.some(event => event.payload[`reason`] === `status.persist.failed`), `diagnosed`);
    await Bun.sleep(40);
    const lost = events.find(event => event.payload[`reason`] === `status.persist.failed`);

    expect(runs).toBe(1);
    expect(failedWrites).toBeGreaterThan(1);
    expect(failedWrites).toBeLessThan(8);
    expect((await memory.api.find(created.id))?.spentRub).toBe(42);
    expect((await memory.api.find(created.id))?.status).toBe(`running`);
    expect(lost?.payload).toStrictEqual({ reason: `status.persist.failed` });
    expect(JSON.stringify(lost?.payload)).not.toContain(`Store down`);
    expect(JSON.stringify(lost?.payload)).not.toContain(`boom`);
  });

  it(`blocks a paid plugin run when the balance policy rejects the user`, async () => {
    const memory = memoryDb();
    let runs = 0;
    const charges: number[] = [];

    const service = TaskService({
      ai,
      billing: {
        blocked: async () => {
          await Promise.resolve();

          return true;
        },
        debit: async (_ownerId, costRub) => {
          await Promise.resolve();
          charges.push(costRub);
        },
      },
      db: memory.db,
      plugins: [
        plugin(async () => {
          runs += 1;
          await Promise.resolve();
        }),
      ],
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Need funds`, pluginId: `work` });
    await waitFor(async () => (await memory.api.find(created.id))?.status === `failed`, `blocked`);

    expect(runs).toBe(0);
    expect(charges).toStrictEqual([]);
    expect((await service.getTask(userId, created.id))?.view.text).toBe(`Недостаточно средств на балансе`);
  });
});

describe(`delegate`, () => {
  it(`offers an independent worker once and filters disabled and ancestor plugins`, async () => {
    const memory = memoryDb();
    const catalogs = new Map<string, string[]>();

    const work = plugin(async context => {
      const task = await context.getTask();
      catalogs.set(task?.goal ?? ``, context.delegates?.map(item => item.id) ?? []);
      if (task?.goal === `Root`) {
        await context.delegate({ goal: `Check`, pluginId: `work` });
      }
      if (task?.goal === `Check`) {
        await context.delegate({ goal: `Collect`, pluginId: `source` });
      }
    });

    const service = TaskService({
      ai,
      db: memory.db,
      plugins: [
        { ...work, acceptsDelegation: `generalist` },
        { ...work, acceptsDelegation: `specialist`, manifest: { ...work.manifest, id: `source` } },
        { ...work, acceptsDelegation: `specialist`, manifest: { ...work.manifest, id: `off`, required: false } },
        { ...work, manifest: { ...work.manifest, id: `private` } },
      ],
    });

    const created = await service.createTask(userId, { goal: `Root`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `workers done`);

    expect(catalogs.get(`Root`)).toStrictEqual([`work`, `source`]);
    expect(catalogs.get(`Check`)).toStrictEqual([`source`]);
    expect(catalogs.get(`Collect`)).toStrictEqual([]);
  });

  it(`allows a four-level chain`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.goal === `L4`) {
        return;
      }
      if (task?.goal === `L3`) {
        await context.delegate({ goal: `L4`, title: `L4` });

        return;
      }
      if (task?.goal === `L2`) {
        await context.delegate({ goal: `L3`, title: `L3` });

        return;
      }
      await context.delegate({ goal: `L2`, title: `L2` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Root`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.children[0]?.goal).toBe(`L2`);
    expect(tree?.children[0]?.children[0]?.goal).toBe(`L3`);
    expect(tree?.children[0]?.children[0]?.children[0]?.goal).toBe(`L4`);
  });

  it(`refuses delegation at depth 8 and reports the depth limit`, async () => {
    const memory = memoryDb();
    const refused = Promise.withResolvers<string | undefined>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      const level = Number(task?.goal ?? `0`);
      if (level >= 8) {
        refused.resolve(delegateError(await context.delegate({ goal: `9`, title: `Too deep` })));

        return;
      }
      await context.delegate({ goal: String(level + 1), title: `L${level + 1}` });
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `0`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);
    let deepest = tree;
    while ((deepest?.children.length ?? 0) > 0) {
      deepest = deepest?.children[0];
    }

    await expect(refused.promise).resolves.toContain(`глубин`);
    expect(deepest?.goal).toBe(`8`);
    expect(deepest?.children).toHaveLength(0);
  });

  it(`creates the eighth child and refuses the ninth`, async () => {
    const memory = memoryDb();
    const refused = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        return;
      }
      for (let index = 0; index < 8; index += 1) {
        await context.delegate({ goal: `Child ${index}`, title: `Kid ${index}` });
      }
      refused.resolve(delegateError(await context.delegate({ goal: `Child 9`, title: `Kid 9` })) !== undefined);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    await expect(refused.promise).resolves.toBe(true);
    expect((await service.getTask(userId, created.id))?.children).toHaveLength(8);
  });

  it(`keeps at most eight children when delegations run together`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        return;
      }
      await Promise.all(
        Array.from({ length: 10 }, async (_, index) =>
          context.delegate({ goal: `Child ${index}`, title: `Kid ${index}` }),
        ),
      );
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    expect((await service.getTask(userId, created.id))?.children).toHaveLength(8);
  });

  it(`refuses a new child when the user already has the open descendant cap`, async () => {
    const memory = memoryDb();
    for (let root = 0; root < 4; root += 1) {
      memory.api.seed(taskRow(`root-${root}`));
      for (let child = 0; child < 8; child += 1) {
        memory.api.seed(
          taskRow(`root-${root}-child-${child}`, {
            parentRunId: `root-${root}`,
            parentTaskId: `root-${root}`,
            rootTaskId: `root-${root}`,
            status: `paused`,
          }),
        );
      }
    }
    const refused = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      refused.resolve(delegateError(await context.delegate({ goal: `Overflow`, title: `Overflow` })) !== undefined);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Fifth`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    await expect(refused.promise).resolves.toBe(true);
    expect((await service.getTask(userId, created.id))?.children).toHaveLength(0);
  });

  it(`allows delegation after more than 32 finished descendants`, async () => {
    const memory = memoryDb();
    memory.api.seed(taskRow(`history-root`));
    for (let child = 0; child < 33; child += 1) {
      memory.api.seed(
        taskRow(`history-child-${child}`, {
          parentRunId: `history-root`,
          parentTaskId: `history-root`,
          rootTaskId: `history-root`,
        }),
      );
    }
    const delegated = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        return;
      }
      delegated.resolve(delegatedNode(await context.delegate({ goal: `Fresh`, title: `Fresh` })) !== undefined);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `After archive`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    await expect(delegated.promise).resolves.toBe(true);
    expect((await service.getTask(userId, created.id))?.children).toHaveLength(1);
  });

  it(`does not apply another user's open children to the cap`, async () => {
    const memory = memoryDb();
    const otherUser = `user-2`;
    for (let child = 0; child < 32; child += 1) {
      memory.api.seed(
        taskRow(`other-child-${child}`, {
          parentRunId: `other-root`,
          parentTaskId: `other-root`,
          rootTaskId: `other-root`,
          status: `paused`,
          userId: otherUser,
        }),
      );
    }
    memory.api.seed(taskRow(`other-root`, { userId: otherUser }));
    const delegated = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        return;
      }
      delegated.resolve(delegatedNode(await context.delegate({ goal: `Mine`, title: `Mine` })) !== undefined);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Isolated`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    await expect(delegated.promise).resolves.toBe(true);
    expect((await service.getTask(userId, created.id))?.children).toHaveLength(1);
  });

  it(`creates only one child when two parents race at the open-child boundary`, async () => {
    const memory = memoryDb();
    memory.api.seed(taskRow(`bound-root`));
    for (let child = 0; child < 31; child += 1) {
      memory.api.seed(
        taskRow(`bound-child-${child}`, {
          parentRunId: `bound-root`,
          parentTaskId: `bound-root`,
          rootTaskId: `bound-root`,
          status: `paused`,
        }),
      );
    }
    const startGate = Promise.withResolvers<boolean>();
    const childGate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        await childGate.promise;

        return;
      }
      await startGate.promise;
      await context.delegate({ goal: `Race ${task?.goal ?? ``}`, title: `Race` });
    });

    const first = await service.createTask(userId, { autonomy: `manual`, goal: `Race A`, pluginId: `work` });
    const second = await service.createTask(userId, { autonomy: `manual`, goal: `Race B`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, first.id))?.status === `running`, `first running`);
    await waitFor(async () => (await service.getTask(userId, second.id))?.status === `running`, `second running`);
    startGate.resolve(true);
    await waitFor(async () => (await memory.api.countOpenChildren()) === 32, `boundary`);
    const raced = await Promise.all([service.getTask(userId, first.id), service.getTask(userId, second.id)]);
    const createdChildren = raced.reduce((sum, node) => sum + (node?.children.length ?? 0), 0);

    expect(createdChildren).toBe(1);
    await expect(memory.api.countOpenChildren()).resolves.toBe(32);
    childGate.resolve(true);
  });

  it(`creates a child on the requested plugin and keeps match when pluginId is omitted`, async () => {
    const memory = memoryDb();

    const image = plugin(async () => {
      await Promise.resolve();
    });

    const media: TaskServerPlugin = {
      ...image,
      manifest: { description: `Image`, id: `image`, name: `Image`, required: true },
      match: () => 0,
    };

    const service = TaskService({
      ai,
      db: memory.db,
      plugins: [
        plugin(async context => {
          const task = await context.getTask();
          if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
            return;
          }
          if (task?.goal === `Pick image`) {
            await context.delegate({ goal: `Draw`, pluginId: `image`, title: `Image` });

            return;
          }
          await context.delegate({ goal: `Match`, title: `Match` });
        }),
        media,
      ],
    });

    const picked = await service.createTask(userId, { autonomy: `manual`, goal: `Pick image`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, picked.id))?.status === `done`, `picked`);
    const matched = await service.createTask(userId, { autonomy: `manual`, goal: `Match parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, matched.id))?.status === `done`, `matched`);

    expect((await service.getTask(userId, picked.id))?.children[0]?.pluginId).toBe(`image`);
    expect((await service.getTask(userId, matched.id))?.children[0]?.pluginId).toBe(`work`);
  });

  it(`returns a plugin error without failing the parent when the plugin is missing or disabled`, async () => {
    const memory = memoryDb();

    const disabled: TaskServerPlugin = {
      manifest: { description: `Image`, id: `image`, name: `Image` },
      match: () => 0,
      run: async () => {
        await Promise.resolve();
      },
    };

    const missing = Promise.withResolvers<string | undefined>();
    const blocked = Promise.withResolvers<string | undefined>();

    const service = TaskService({
      ai,
      db: memory.db,
      plugins: [
        plugin(async context => {
          const task = await context.getTask();
          if (task?.goal === `Missing`) {
            missing.resolve(delegateError(await context.delegate({ goal: `Nope`, pluginId: `absent`, title: `Nope` })));

            return;
          }
          blocked.resolve(delegateError(await context.delegate({ goal: `Nope`, pluginId: `image`, title: `Nope` })));
        }),
        disabled,
      ],
    });

    const absent = await service.createTask(userId, { autonomy: `manual`, goal: `Missing`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, absent.id))?.status === `done`, `absent`);
    const off = await service.createTask(userId, { autonomy: `manual`, goal: `Disabled`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, off.id))?.status === `done`, `off`);

    await expect(missing.promise).resolves.toContain(`не найден`);
    await expect(blocked.promise).resolves.toContain(`выключен`);
    expect((await service.getTask(userId, absent.id))?.status).toBe(`done`);
    expect((await service.getTask(userId, off.id))?.status).toBe(`done`);
  });

  it(`returns a failed child after await runTask when the error message cannot be stored`, async () => {
    const memory = memoryDb();
    let childRuns = 0;

    const db = mapTasks(memory.db, api => ({
      ...api,
      addMessage: async (taskId: string, role: string, content: string, attachments?: unknown[]) => {
        if (role === `assistant` && content === `child boom`) {
          throw new Error(`persist failed`);
        }

        return api.addMessage(taskId, role, content, attachments);
      },
    }));

    const seen = Promise.withResolvers<string | undefined>();

    const service = start(db, async context => {
      const task = await context.getTask();
      if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
        childRuns += 1;
        await context.recordCost(42);
        throw new Error(`child boom`);
      }
      const child = delegatedNode(await context.delegate({ goal: `Kid`, title: `Kid` }));
      seen.resolve(child?.status);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Parent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);

    await expect(seen.promise).resolves.toBe(`failed`);
    expect(childRuns).toBe(1);
    expect(tree?.children[0]?.status).toBe(`failed`);
    expect(tree?.children[0]?.spentRub).toBe(42);
  });

  it(`inherits the parent project on the child task`, async () => {
    const memory = memoryDb();
    const dir = await mkdtemp(join(tmpdir(), `snappy-project-`));

    const service = TaskService({
      ai,
      allowLocalProject: true,
      db: memory.db,
      plugins: [
        plugin(async context => {
          const task = await context.getTask();
          if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
            return;
          }
          await context.delegate({ goal: `Child work`, title: `Kid` });
        }),
      ],
    });

    const project = await service.createProject(userId, { localPath: dir, name: `Folder` });

    const created = await service.createTask(userId, {
      autonomy: `manual`,
      goal: `Parent`,
      pluginId: `work`,
      projectId: project.id,
    });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.projectId).toBe(project.id);
    expect(tree?.children[0]?.projectId).toBe(project.id);
  });

  it(`matches a project plugin from the inherited project when pluginId is omitted`, async () => {
    const memory = memoryDb();
    const dir = await mkdtemp(join(tmpdir(), `snappy-project-`));

    const projectPlugin: TaskServerPlugin = {
      manifest: { description: `Project`, id: `project`, name: `Project`, required: true },
      match: input => (input.projectId === undefined || input.projectId === `` ? 0 : 100),
      run: async () => {
        await Promise.resolve();
      },
    };

    const service = TaskService({
      ai,
      allowLocalProject: true,
      db: memory.db,
      plugins: [
        plugin(async context => {
          const task = await context.getTask();
          if (task?.parentTaskId !== null && task?.parentTaskId !== undefined) {
            return;
          }
          await context.delegate({ goal: `Child work`, title: `Kid` });
        }),
        projectPlugin,
      ],
    });

    const project = await service.createProject(userId, { localPath: dir, name: `Folder` });

    const created = await service.createTask(userId, {
      autonomy: `manual`,
      goal: `Parent`,
      pluginId: `work`,
      projectId: project.id,
    });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    const tree = await service.getTask(userId, created.id);

    expect(tree?.children[0]?.pluginId).toBe(`project`);
  });
});

describe(`chatModel`, () => {
  it(`blocks the reviewer model when the budget is already spent`, async () => {
    const memory = memoryDb();
    let issued = 0;

    const client = {
      ...ai,
      chat: () => {
        issued += 1;

        return { capabilities: { input: [`text`] }, completions: () => chatSession(10) };
      },
    } as unknown as Ai;

    const gate = Promise.withResolvers<boolean>();
    let blocked = false;

    const service = start(
      memory.db,
      async context => {
        await gate.promise;
        try {
          await context.chatModel();
        } catch (error) {
          blocked = error instanceof Error && error.message === `Бюджет задачи исчерпан`;
        }
      },
      client,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Review`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    const issuedBefore = issued;
    await memory.api.update(created.id, { budgetRub: 42, spentRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);

    expect(blocked).toBe(true);
    expect(issued).toBe(issuedBefore);
  });

  it(`still records reviewer cost after chatModel`, async () => {
    const memory = memoryDb();

    const service = start(memory.db, async context => {
      const model = await context.chatModel();
      await model.completions({ messages: [{ content: `Review`, role: `user` }] }).assistant();
      await context.recordCost(10);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Review cost`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);

    expect((await service.getTask(userId, created.id))?.spentRub).toBe(10);
  });

  it.each([`pause`, `stop`] as const)(`does not start a review call after %s during preparation`, async action => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let issued = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      chat: () => ({
        capabilities: { input: [`text`] },
        completions: () => {
          issued += 1;

          return chatSession(42, `Review`);
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          hold.arm();
          const model = await context.chatModel();
          await model.completions({ messages: [{ content: `Review`, role: `user` }] }).assistant();
          await context.recordCost(42);
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Review halt`, pluginId: `work` });
    await hold.entered;
    await haltTask(service, created.id, action);
    hold.release();
    await waitFor(async () => (await memory.api.find(created.id))?.status !== `running`, `halted`);
    await Bun.sleep(40);

    expect(issued).toBe(0);
    expect(charges).toStrictEqual([]);
    expect((await memory.api.find(created.id))?.spentRub).toBe(0);
  });

  it(`does not start a stale review call after resume`, async () => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let issued = 0;
    let runs = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      chat: () => ({
        capabilities: { input: [`text`] },
        completions: () => {
          issued += 1;

          return chatSession(42, `Review`);
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          runs += 1;
          if (runs === 1) {
            hold.arm();
          }
          const model = await context.chatModel();
          await model.completions({ messages: [{ content: `Review`, role: `user` }] }).assistant();
          await context.recordCost(42);
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Review resume`, pluginId: `work` });
    await hold.entered;
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => runs === 2, `second run`);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    hold.release();
    await Bun.sleep(40);

    expect(issued).toBe(1);
    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
  });

  it(`records a finished review call after pause`, async () => {
    const memory = memoryDb();
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();
    const charges: number[] = [];

    const client = {
      ...ai,
      chat: () => ({
        capabilities: { input: [`text`] },
        completions: () => ({
          ...chatSession(42, `Review`),
          assistant: async () => {
            entered.resolve(true);
            await gate.promise;

            return { content: `Review`, role: `assistant` as const };
          },
        }),
      }),
    } as unknown as Ai;

    const service = billed(
      memory.db,
      [
        plugin(async context => {
          const model = await context.chatModel();
          await model.completions({ messages: [{ content: `Review`, role: `user` }] }).assistant();
          await context.recordCost(42);
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Review inflight`, pluginId: `work` });
    await entered.promise;
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await waitFor(async () => (await memory.api.find(created.id))?.spentRub === 42, `spent`);

    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.status).toBe(`paused`);
  });
});

describe(`generateImage`, () => {
  it(`blocks generation when the budget is already spent`, async () => {
    const memory = memoryDb();
    let generated = 0;

    const client = {
      ...ai,
      image: () => ({
        generate: async () => {
          await Promise.resolve();
          generated += 1;

          return { bytes: new Uint8Array([1]), cost: 10 };
        },
      }),
    } as unknown as Ai;

    const gate = Promise.withResolvers<boolean>();

    const service = start(
      memory.db,
      async context => {
        await gate.promise;
        await context.generateImage({ prompt: `Too late` });
      },
      client,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Image`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42, spentRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);

    expect(generated).toBe(0);
  });

  it(`records image cost after generation even when it exceeds the budget`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const client = {
      ...ai,
      image: () => ({
        generate: async () => {
          await Promise.resolve();

          return { bytes: new Uint8Array([1]), cost: 50 };
        },
      }),
    } as unknown as Ai;

    const service = start(
      memory.db,
      async context => {
        await gate.promise;
        await context.generateImage({ prompt: `Over` });
      },
      client,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Image`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);

    expect((await service.getTask(userId, created.id))?.spentRub).toBe(50);
    expect((await service.getTask(userId, created.id))?.artifacts).toHaveLength(1);
    expect((await service.getTask(userId, created.id))?.artifacts[0]?.kind).toBe(`image`);
  });

  it.each([`pause`, `stop`] as const)(`does not start image generation after %s during preparation`, async action => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let generated = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      image: () => ({
        generate: async () => {
          generated += 1;
          await Promise.resolve();

          return { bytes: new Uint8Array([1]), cost: 42 };
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          hold.arm();
          await context.generateImage({ prompt: `Cover` });
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Image halt`, pluginId: `work` });
    await hold.entered;
    await haltTask(service, created.id, action);
    hold.release();
    await waitFor(async () => (await memory.api.find(created.id))?.status !== `running`, `halted`);
    await Bun.sleep(40);

    expect(generated).toBe(0);
    expect(charges).toStrictEqual([]);
    expect((await memory.api.find(created.id))?.spentRub).toBe(0);
  });

  it(`does not start a stale image generation after resume`, async () => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let generated = 0;
    let runs = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      image: () => ({
        generate: async () => {
          generated += 1;
          await Promise.resolve();

          return { bytes: new Uint8Array([1]), cost: 42 };
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          runs += 1;
          if (runs === 1) {
            hold.arm();
          }
          await context.generateImage({ prompt: `Cover` });
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Image resume`, pluginId: `work` });
    await hold.entered;
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => runs === 2, `second run`);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    hold.release();
    await Bun.sleep(40);

    expect(generated).toBe(1);
    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
  });

  it(`records a finished image call after pause`, async () => {
    const memory = memoryDb();
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();
    const charges: number[] = [];

    const client = {
      ...ai,
      image: () => ({
        generate: async () => {
          entered.resolve(true);
          await gate.promise;

          return { bytes: new Uint8Array([1]), cost: 42 };
        },
      }),
    } as unknown as Ai;

    const service = billed(
      memory.db,
      [
        plugin(async context => {
          await context.generateImage({ prompt: `Cover` });
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Image inflight`, pluginId: `work` });
    await entered.promise;
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await waitFor(async () => (await memory.api.find(created.id))?.spentRub === 42, `spent`);

    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.status).toBe(`paused`);
  });
});

describe(`webSearch`, () => {
  it(`records search cost and fails when the call exceeds the budget`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const service = start(memory.db, async context => {
      await gate.promise;
      await context.webSearch(`query`);
    });

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Search`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 41 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);

    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
  });

  it.each([`pause`, `stop`] as const)(`does not start web search after %s during preparation`, async action => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let issued = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      webSearch: () => ({
        capabilities: { input: [`text`] },
        completions: () => {
          issued += 1;

          return chatSession(42, `Found`);
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          hold.arm();
          await context.webSearch(`query`);
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Search halt`, pluginId: `work` });
    await hold.entered;
    await haltTask(service, created.id, action);
    hold.release();
    await waitFor(async () => (await memory.api.find(created.id))?.status !== `running`, `halted`);
    await Bun.sleep(40);

    expect(issued).toBe(0);
    expect(charges).toStrictEqual([]);
    expect((await memory.api.find(created.id))?.spentRub).toBe(0);
  });

  it(`does not start a stale web search after resume`, async () => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let issued = 0;
    let runs = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      webSearch: () => ({
        capabilities: { input: [`text`] },
        completions: () => {
          issued += 1;

          return chatSession(42, `Found`);
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          runs += 1;
          if (runs === 1) {
            hold.arm();
          }
          await context.webSearch(`query`);
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Search resume`, pluginId: `work` });
    await hold.entered;
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => runs === 2, `second run`);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    hold.release();
    await Bun.sleep(40);

    expect(issued).toBe(1);
    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
  });

  it(`records a finished web search after pause`, async () => {
    const memory = memoryDb();
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();
    const charges: number[] = [];

    const client = {
      ...ai,
      webSearch: () => ({
        capabilities: { input: [`text`] },
        completions: () => ({
          ...chatSession(42, `Found`),
          assistant: async () => {
            entered.resolve(true);
            await gate.promise;

            return { content: `Found`, role: `assistant` as const };
          },
        }),
      }),
    } as unknown as Ai;

    const service = billed(
      memory.db,
      [
        plugin(async context => {
          await context.webSearch(`query`);
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Search inflight`, pluginId: `work` });
    await entered.promise;
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await waitFor(async () => (await memory.api.find(created.id))?.spentRub === 42, `spent`);

    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.status).toBe(`paused`);
  });
});

describe(`runAgent`, () => {
  it(`records model cost and fails after an overspend`, async () => {
    const memory = memoryDb();
    const gate = Promise.withResolvers<boolean>();

    const client = {
      ...ai,
      chat: () => ({ capabilities: { input: [`text`] }, completions: () => chatSession(50) }),
    } as unknown as Ai;

    const service = start(
      memory.db,
      async context => {
        await gate.promise;
        await context.runAgent({ systemPrompt: [[`role`, `Work`]] });
      },
      client,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Agent`, pluginId: `work` });
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `running`, `running`);
    await memory.api.update(created.id, { budgetRub: 42 });
    gate.resolve(true);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `failed`, `failed`);

    expect((await service.getTask(userId, created.id))?.spentRub).toBe(50);
  });

  it.each([`pause`, `stop`] as const)(`does not start the agent after %s during preparation`, async action => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let issued = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      chat: () => ({
        capabilities: { input: [`text`] },
        completions: () => {
          issued += 1;

          return chatSession(42);
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          hold.arm();
          await context.runAgent({ systemPrompt: [[`role`, `Work`]] });
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Agent halt`, pluginId: `work` });
    await hold.entered;
    await haltTask(service, created.id, action);
    hold.release();
    await waitFor(async () => (await memory.api.find(created.id))?.status !== `running`, `halted`);
    await Bun.sleep(40);

    expect(issued).toBe(0);
    expect(charges).toStrictEqual([]);
    expect((await memory.api.find(created.id))?.spentRub).toBe(0);
  });

  it(`does not start a stale agent or bind it to the resumed live run`, async () => {
    const memory = memoryDb();
    const hold = holdNextSettings(memory.db);
    let issued = 0;
    let runs = 0;
    const charges: number[] = [];

    const client = {
      ...ai,
      chat: () => ({
        capabilities: { input: [`text`] },
        completions: () => {
          issued += 1;

          return chatSession(42);
        },
      }),
    } as unknown as Ai;

    const service = billed(
      hold.db,
      [
        plugin(async context => {
          runs += 1;
          if (runs === 1) {
            hold.arm();
          }
          await context.runAgent({ systemPrompt: [[`role`, `Work`]] });
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Agent resume`, pluginId: `work` });
    await hold.entered;
    await service.pauseTask(userId, created.id);
    await service.resumeTask(userId, created.id);
    await waitFor(() => runs === 2, `second run`);
    await waitFor(async () => (await service.getTask(userId, created.id))?.status === `done`, `done`);
    hold.release();
    await Bun.sleep(40);

    expect(issued).toBe(1);
    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.spentRub).toBe(42);
    expect((await service.getTask(userId, created.id))?.status).toBe(`done`);
  });

  it(`records a finished agent call after pause`, async () => {
    const memory = memoryDb();
    const entered = Promise.withResolvers<boolean>();
    const gate = Promise.withResolvers<boolean>();
    const charges: number[] = [];

    const client = {
      ...ai,
      chat: () => ({
        capabilities: { input: [`text`] },
        completions: () => ({
          ...chatSession(42),
          assistant: async () => {
            entered.resolve(true);
            await gate.promise;

            return { content: `Done`, role: `assistant` as const };
          },
        }),
      }),
    } as unknown as Ai;

    const service = billed(
      memory.db,
      [
        plugin(async context => {
          await context.runAgent({ systemPrompt: [[`role`, `Work`]] });
        }),
      ],
      client,
      charges,
    );

    const created = await service.createTask(userId, { autonomy: `manual`, goal: `Agent inflight`, pluginId: `work` });
    await entered.promise;
    await service.pauseTask(userId, created.id);
    gate.resolve(true);
    await waitFor(async () => (await memory.api.find(created.id))?.spentRub === 42, `spent`);

    expect(charges).toStrictEqual([42]);
    expect((await service.getTask(userId, created.id))?.status).toBe(`paused`);
  });
});
