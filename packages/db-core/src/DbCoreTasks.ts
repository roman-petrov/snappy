/* eslint-disable functional/no-promise-reject */
/* eslint-disable unicorn/no-null */
/* eslint-disable functional/no-expression-statements */
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";

import { and, asc, count, desc, eq, inArray, isNotNull, isNull, lt, or, sql } from "drizzle-orm";

import type { DbCoreDb } from "./DbCoreClient";
import type {
  DbCoreHumanRequest,
  DbCoreProject,
  DbCoreTask,
  DbCoreTaskArtifact,
  DbCoreTaskEvent,
  DbCoreTaskMessage,
} from "./DbCoreTaskTypes";

import { DbCoreConvert } from "./DbCoreConvert";
import {
  taskHumanRequest as humanTable,
  taskMessage as messageTable,
  project as projectTable,
  task,
  taskArtifact as taskArtifactTable,
  taskEvent,
} from "./DbCoreSchema";

type DbCoreProjectCreate = { localPath: string; name: string };

type DbCoreTaskCreate = {
  autonomy: string;
  budgetRub?: number;
  directAi?: boolean;
  flowId: string;
  goal: string;
  id?: string;
  locale?: `en` | `ru`;
  model?: null | string;
  models?: null | Partial<Record<string, string>>;
  parentRunId?: string;
  parentTaskId?: string;
  projectId?: string;
  rootTaskId?: string;
  spentRub?: number;
  status?: string;
  steps?: unknown[];
  title: string;
  view?: Record<string, unknown>;
};

type DbCoreTaskPatch = {
  autonomy?: string;
  budgetRub?: null | number;
  currentStepId?: null | string;
  finishedAt?: Date | null;
  flowId?: string;
  goal?: string;
  model?: null | string;
  models?: null | Partial<Record<string, string>>;
  parentRunId?: null | string;
  parentTaskId?: null | string;
  projectId?: null | string;
  rootTaskId?: string;
  spentRub?: number;
  status?: string;
  steps?: unknown[];
  title?: string;
  view?: Record<string, unknown>;
};

const toTask = (row: DbCoreTask): DbCoreTask => ({
  ...row,
  budgetRub: row.budgetRub === null ? null : DbCoreConvert.amount(row.budgetRub),
  spentRub: DbCoreConvert.amount(row.spentRub),
});

export const DbCoreTasks = (db: DbCoreDb, userId: string) => {
  const ownedTaskIds = () => db.select({ id: task.id }).from(task).where(eq(task.userId, userId));
  const ownedTask = (id: string) => and(eq(task.id, id), eq(task.userId, userId));

  const write = async (id: string, values: PgUpdateSetSource<typeof task>): Promise<DbCoreTask> => {
    const rows = await db.update(task).set(values).where(ownedTask(id)).returning();

    return toTask(DbCoreConvert.first(rows));
  };

  const find = async (id: string): Promise<DbCoreTask | undefined> => {
    const [row] = await db.select().from(task).where(ownedTask(id)).limit(1);

    return row === undefined ? undefined : toTask(row);
  };

  const findProject = async (id: string): Promise<DbCoreProject | undefined> => {
    const [row] = await db
      .select()
      .from(projectTable)
      .where(and(eq(projectTable.id, id), eq(projectTable.userId, userId)))
      .limit(1);

    return row;
  };

  const requireOwnedTask = async (taskId: string) => {
    if ((await find(taskId)) === undefined) {
      throw new Error(`Expected row`);
    }
  };

  const requireOwnedProject = async (projectId: string) => {
    if ((await findProject(projectId)) === undefined) {
      throw new Error(`Expected row`);
    }
  };

  const create = async (input: DbCoreTaskCreate): Promise<DbCoreTask> => {
    if (input.projectId !== undefined) {
      await requireOwnedProject(input.projectId);
    }
    if (input.parentTaskId !== undefined) {
      await requireOwnedTask(input.parentTaskId);
    }
    const id = input.id ?? crypto.randomUUID();
    if (input.rootTaskId !== undefined && input.rootTaskId !== id) {
      await requireOwnedTask(input.rootTaskId);
    }
    const rows = await db
      .insert(task)
      .values({
        autonomy: input.autonomy,
        budgetRub: input.budgetRub ?? null,
        directAi: input.directAi ?? false,
        flowId: input.flowId,
        goal: input.goal,
        id,
        locale: input.locale,
        model: input.model ?? null,
        models: input.models ?? null,
        parentRunId: input.parentRunId ?? null,
        parentTaskId: input.parentTaskId ?? null,
        projectId: input.projectId ?? null,
        rootTaskId: input.rootTaskId ?? id,
        spentRub: input.spentRub ?? 0,
        status: input.status ?? `queued`,
        steps: input.steps ?? [],
        title: input.title,
        userId,
        view: input.view ?? {},
      })
      .returning();

    return toTask(DbCoreConvert.first(rows));
  };

  const addCost = async (id: string, amount: number): Promise<DbCoreTask> =>
    write(id, { spentRub: sql`${task.spentRub} + ${amount}` });

  const listRoot = async (page?: {
    before?: { createdAt: Date; id: string };
    limit: number;
  }): Promise<DbCoreTask[]> => {
    const before = page?.before;

    const query = db
      .select()
      .from(task)
      .where(
        and(
          eq(task.userId, userId),
          isNull(task.parentTaskId),
          before === undefined
            ? undefined
            : or(
                lt(task.createdAt, before.createdAt),
                and(eq(task.createdAt, before.createdAt), lt(task.id, before.id)),
              ),
        ),
      )
      .orderBy(desc(page === undefined ? task.updatedAt : task.createdAt), desc(task.id));

    const rows = await (page === undefined ? query : query.limit(page.limit));

    return rows.map(toTask);
  };

  const listBoardUpdates = async (changedTasks: string[]): Promise<DbCoreTask[]> => {
    const changedRoots = db
      .select({ id: task.rootTaskId })
      .from(task)
      .where(and(eq(task.userId, userId), inArray(task.id, changedTasks)));

    const rows = await db
      .select()
      .from(task)
      .where(
        and(
          eq(task.userId, userId),
          isNull(task.parentTaskId),
          or(
            inArray(task.status, [`paused`, `queued`, `running`, `waiting_human`]),
            changedTasks.length === 0 ? undefined : inArray(task.id, changedRoots),
          ),
        ),
      );

    return rows.map(toTask);
  };

  const listChildren = async (parentTaskId: string): Promise<DbCoreTask[]> => {
    const rows = await db
      .select()
      .from(task)
      .where(and(eq(task.userId, userId), eq(task.parentTaskId, parentTaskId)))
      .orderBy(asc(task.createdAt));

    return rows.map(toTask);
  };

  const countOpenChildren = async (): Promise<number> => {
    const [row] = await db
      .select({ total: count() })
      .from(task)
      .where(
        and(
          eq(task.userId, userId),
          isNotNull(task.parentTaskId),
          inArray(task.status, [`paused`, `queued`, `running`, `waiting_human`]),
        ),
      );

    return row?.total ?? 0;
  };

  const update = async (id: string, patch: DbCoreTaskPatch): Promise<DbCoreTask> => {
    if (patch.projectId !== undefined && patch.projectId !== null) {
      await requireOwnedProject(patch.projectId);
    }
    if (patch.parentTaskId !== undefined && patch.parentTaskId !== null) {
      await requireOwnedTask(patch.parentTaskId);
    }
    if (patch.rootTaskId !== undefined) {
      await requireOwnedTask(patch.rootTaskId);
    }

    return write(id, patch);
  };

  const addEvent = async (
    taskId: string,
    type: string,
    payload: Record<string, unknown> = {},
  ): Promise<DbCoreTaskEvent> =>
    db.transaction(async tx => {
      const [owned] = await tx.select({ id: task.id }).from(task).where(ownedTask(taskId)).for(`update`).limit(1);
      if (owned === undefined) {
        throw new Error(`Expected row`);
      }
      const [last] = await tx
        .select({ seq: taskEvent.seq })
        .from(taskEvent)
        .where(eq(taskEvent.taskId, taskId))
        .orderBy(desc(taskEvent.seq))
        .limit(1);

      const seq = (last?.seq ?? 0) + 1;

      const rows = await tx
        .insert(taskEvent)
        .values({ id: crypto.randomUUID(), payload, seq, taskId, type })
        .returning();

      return DbCoreConvert.first(rows);
    });

  const messages = async (taskId: string): Promise<DbCoreTaskMessage[]> =>
    db
      .select()
      .from(messageTable)
      .where(and(eq(messageTable.taskId, taskId), inArray(messageTable.taskId, ownedTaskIds())))
      .orderBy(asc(messageTable.createdAt));

  const addMessage = async (
    taskId: string,
    role: string,
    content: string,
    attachments: unknown[] = [],
  ): Promise<DbCoreTaskMessage> => {
    await requireOwnedTask(taskId);
    const rows = await db
      .insert(messageTable)
      .values({ attachments, content, id: crypto.randomUUID(), role, taskId })
      .returning();

    return DbCoreConvert.first(rows);
  };

  const addHuman = async (input: {
    kind?: string;
    options?: unknown[];
    question: string;
    sourceRunId?: string;
    sourceTaskId?: string;
    taskId: string;
  }): Promise<DbCoreHumanRequest> => {
    await requireOwnedTask(input.taskId);
    if (input.sourceTaskId !== undefined) {
      await requireOwnedTask(input.sourceTaskId);
    }
    const rows = await db
      .insert(humanTable)
      .values({
        id: crypto.randomUUID(),
        kind: input.kind ?? `question`,
        options: input.options ?? [],
        question: input.question,
        sourceRunId: input.sourceRunId ?? null,
        sourceTaskId: input.sourceTaskId ?? null,
        status: `pending`,
        taskId: input.taskId,
      })
      .returning();

    return DbCoreConvert.first(rows);
  };

  const findHuman = async (id: string): Promise<DbCoreHumanRequest | undefined> => {
    const [row] = await db
      .select()
      .from(humanTable)
      .where(and(eq(humanTable.id, id), inArray(humanTable.taskId, ownedTaskIds())))
      .limit(1);

    return row;
  };

  const answerHuman = async (id: string, answer: Record<string, unknown>): Promise<DbCoreHumanRequest | undefined> => {
    const [row] = await db
      .update(humanTable)
      .set({ answer, answeredAt: new Date(), status: `answered` })
      .where(and(eq(humanTable.id, id), eq(humanTable.status, `pending`), inArray(humanTable.taskId, ownedTaskIds())))
      .returning();

    return row;
  };

  const listHumans = async (taskId: string): Promise<DbCoreHumanRequest[]> =>
    db
      .select()
      .from(humanTable)
      .where(and(eq(humanTable.taskId, taskId), inArray(humanTable.taskId, ownedTaskIds())))
      .orderBy(desc(humanTable.createdAt));

  const cancelHumans = async (taskId: string, sourceTaskId?: string) => {
    await db
      .update(humanTable)
      .set({ answeredAt: new Date(), status: `cancelled` })
      .where(
        and(
          eq(humanTable.taskId, taskId),
          inArray(humanTable.taskId, ownedTaskIds()),
          eq(humanTable.status, `pending`),
          sourceTaskId === undefined ? undefined : eq(humanTable.sourceTaskId, sourceTaskId),
        ),
      );
  };

  const addArtifact = async (input: {
    kind: string;
    metadata?: Record<string, unknown>;
    mime?: string;
    taskId: string;
    text?: string;
    title?: string;
    url?: string;
  }): Promise<DbCoreTaskArtifact> => {
    await requireOwnedTask(input.taskId);
    const rows = await db
      .insert(taskArtifactTable)
      .values({
        id: crypto.randomUUID(),
        kind: input.kind,
        metadata: input.metadata ?? {},
        mime: input.mime ?? ``,
        taskId: input.taskId,
        text: input.text ?? ``,
        title: input.title ?? ``,
        url: input.url ?? ``,
      })
      .returning();

    return DbCoreConvert.first(rows);
  };

  const artifacts = async (taskId: string): Promise<DbCoreTaskArtifact[]> =>
    db
      .select()
      .from(taskArtifactTable)
      .where(and(eq(taskArtifactTable.taskId, taskId), inArray(taskArtifactTable.taskId, ownedTaskIds())))
      .orderBy(asc(taskArtifactTable.createdAt));

  const createProject = async ({ localPath, name }: DbCoreProjectCreate): Promise<DbCoreProject> => {
    const rows = await db.insert(projectTable).values({ localPath, name, userId }).returning();

    return DbCoreConvert.first(rows);
  };

  const listProjects = async (): Promise<DbCoreProject[]> =>
    db.select().from(projectTable).where(eq(projectTable.userId, userId)).orderBy(desc(projectTable.updatedAt));

  return {
    addArtifact,
    addCost,
    addEvent,
    addHuman,
    addMessage,
    answerHuman,
    artifacts,
    cancelHumans,
    countOpenChildren,
    create,
    createProject,
    find,
    findHuman,
    findProject,
    listBoardUpdates,
    listChildren,
    listHumans,
    listProjects,
    listRoot,
    messages,
    update,
  };
};
