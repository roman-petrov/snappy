/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable @typescript-eslint/no-use-before-define */
/* eslint-disable @typescript-eslint/prefer-destructuring */
/* eslint-disable no-await-in-loop */
/* eslint-disable no-duplicate-imports */
/* eslint-disable @typescript-eslint/naming-convention */
/* eslint-disable no-underscore-dangle */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/try-complexity */
/* eslint-disable unicorn/no-null */
import type { AgentClient } from "@snappy/agent";
import type { Db, DbTask } from "@snappy/db";
import type { Locale } from "@snappy/intl";

import { Agent } from "@snappy/agent";
import { type Ai, type AiChatModel, AiModelChoice, AiVision, type EnabledModels, type ModelPurpose } from "@snappy/ai";
import { stat } from "node:fs/promises";
import { isAbsolute } from "node:path";

import type {
  TaskPluginContext,
  TaskPluginInfo,
  TaskPluginMatchInput,
  TaskPluginProject,
  TaskServerPlugin,
} from "./Plugin";
import type {
  CreateProjectInput,
  CreateTaskInput,
  ProjectDto,
  TaskAttachment,
  TaskAutonomy,
  TaskBoardCursor,
  TaskEvent,
  TaskModels,
  TaskNode,
  TaskStatus,
  TaskStep,
  TaskView,
} from "./Types";

import { TaskDto } from "./TaskDto";
import { TaskLimits } from "./TaskLimits";
import { TaskStatus as Status } from "./TaskStatus";
import { TaskText } from "./TaskText";
import { TaskTree } from "./TaskTree";

type LiveRun = {
  appendUserText?: (message: LiveUserMessage) => void;
  epoch: number;
  inbox: LiveUserMessage[];
  stop: () => void;
};

type LiveUserMessage = { attachments: TaskAttachment[]; content: string; role: `user` };

type PendingFailure = { epoch: number; message: string; reported?: boolean; userId: string };

type TaskBilling = {
  blocked: (userId: string) => Promise<boolean>;
  debit: (userId: string, costRub: number) => Promise<void>;
};

type TaskServiceConfig = {
  ai: Ai;
  aiForKey?: (key: string) => Ai;
  allowLocalProject?: boolean;
  billing?: TaskBilling;
  db: Db;
  locale?: Locale;
  plugins?: readonly TaskServerPlugin[];
};

const {
  allowedId,
  asModels,
  asSteps,
  asView,
  autonomyOf,
  fillMissing,
  modelsOf,
  statusOf,
  toArtifact,
  toEvent,
  toHuman,
  toMessage,
  toProject,
} = TaskDto;

const {
  agentMessage,
  answerText,
  firstLine,
  imageDataUrl,
  imageMime,
  isAudioAttachment,
  isImageAttachment,
  iso,
  sourceImage,
  textOfLastAssistant,
} = TaskText;

const stepsForPlugin = (plugin: TaskServerPlugin): TaskStep[] =>
  (plugin.manifest.steps ?? []).map(step => ({ id: step.id, status: `pending`, title: step.title }));

const BudgetExhausted = `Бюджет задачи исчерпан`;
const BalanceBlocked = `Недостаточно средств на балансе`;

const fail = (message: string, cause?: unknown): never => {
  throw cause === undefined ? new Error(message) : new Error(message, { cause });
};

const rethrow = (error: unknown): never => {
  throw error;
};

const purposeLabel: Record<ModelPurpose, string> = {
  chat: `текста`,
  image: `изображений`,
  speechRecognition: `расшифровки аудио`,
  vision: `анализа изображений`,
  webSearch: `веб-поиска`,
};

const missingModelMessage = (purpose: ModelPurpose, previous?: string) =>
  previous === undefined
    ? `Нет разрешённой модели для ${purposeLabel[purpose]}. Включите модель в настройках или выберите её в задаче.`
    : `Модель ${previous} отключена. Выберите разрешённую модель для ${purposeLabel[purpose]}.`;

const replacedModelMessage = (purpose: ModelPurpose, previous: string, next: string) =>
  `Модель ${previous} для ${purposeLabel[purpose]} отключена. Для следующего вызова используется ${next}.`;

export const TaskService = ({
  ai,
  aiForKey,
  allowLocalProject = false,
  billing,
  db,
  locale = `ru`,
  plugins = [],
}: TaskServiceConfig) => {
  const pluginMap = new Map(plugins.map(plugin => [plugin.manifest.id, plugin]));
  const listeners = new Set<(userId: string, event: TaskEvent) => void>();
  const live = new Map<string, LiveRun>();
  const waiters = new Map<string, PromiseWithResolvers<Record<string, unknown>>>();
  const epochs = new Map<string, number>();
  const recoveries = new Map<string, Promise<void>>();
  const pendingFailures = new Map<string, PendingFailure>();
  const persistingFailures = new Set<string>();
  const locks = new Map<string, Promise<void>>();

  const withLock = async <T>(key: string, work: () => Promise<T> | T): Promise<T> => {
    const previous = locks.get(key) ?? Promise.resolve();
    const next = Promise.withResolvers<boolean>();

    const current = previous
      .catch(() => undefined)
      .then(async () => {
        await next.promise;

        return undefined;
      });
    locks.set(key, current);
    await previous.catch(() => undefined);
    try {
      return await work();
    } finally {
      next.resolve(true);
      if (locks.get(key) === current) {
        locks.delete(key);
      }
    }
  };

  const epochOf = (taskId: string) => epochs.get(taskId) ?? 0;

  const bumpEpoch = (taskId: string) => {
    const next = epochOf(taskId) + 1;
    epochs.set(taskId, next);

    return next;
  };

  const subscribe = (listener: (userId: string, event: TaskEvent) => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

  const publish = (userId: string, event: TaskEvent) => {
    for (const listener of listeners) {
      listener(userId, event);
    }
  };

  const emitEvent = async (userId: string, taskId: string, type: string, payload: Record<string, unknown> = {}) => {
    try {
      const event = await db.tasks(userId).addEvent(taskId, type, payload);
      publish(userId, toEvent(event));
    } catch {
      // A deleted task must not break the worker.
    }
  };

  const updateTask = async (
    userId: string,
    taskId: string,
    patch: Parameters<ReturnType<typeof db.tasks>[`update`]>[1],
    eventType = `task.updated`,
    payload: Record<string, unknown> = {},
  ) => {
    const row = await db.tasks(userId).update(taskId, patch);
    await emitEvent(userId, taskId, eventType, payload);

    return row;
  };

  const current = async (userId: string, taskId: string) => db.tasks(userId).find(taskId);

  const haltedNow = async (userId: string, taskId: string) => {
    const row = await current(userId, taskId);

    return row === undefined || Status.halted(row.status);
  };

  const staleRun = async (userId: string, taskId: string, epoch: number) =>
    epochOf(taskId) !== epoch || (await haltedNow(userId, taskId));

  const assertRunOpen = async (userId: string, taskId: string, epoch: number) => {
    if (await staleRun(userId, taskId, epoch)) {
      fail(`Задача остановлена`);
    }
  };

  const ancestorTasks = async (userId: string, parentTaskId: null | string) => {
    const tasks = db.tasks(userId);
    const ancestors = new Map<string, DbTask>();
    let cursor = parentTaskId;
    while (cursor !== null && cursor !== `` && !ancestors.has(cursor)) {
      const parent = await tasks.find(cursor);
      if (parent === undefined) {
        break;
      }
      ancestors.set(cursor, parent);
      cursor = parent.parentTaskId;
    }

    return [...ancestors.values()];
  };

  const budgetBlocked = async (userId: string, taskId: string) => {
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task === undefined) {
      return true;
    }
    if (TaskLimits.budgetExhausted(task.spentRub, task.budgetRub)) {
      return true;
    }
    for (const parent of await ancestorTasks(userId, task.parentTaskId)) {
      if (TaskLimits.budgetExhausted(parent.spentRub, parent.budgetRub)) {
        return true;
      }
    }

    return false;
  };

  const failBudget = async (userId: string, taskId: string) => {
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task === undefined || Status.terminal(task.status)) {
      return;
    }
    bumpEpoch(taskId);
    live.get(taskId)?.stop();
    live.delete(taskId);
    dropWaiters(await tasks.listHumans(taskId));
    await tasks.cancelHumans(taskId);
    await tasks.addMessage(taskId, `assistant`, BudgetExhausted);
    await updateTask(userId, taskId, {
      finishedAt: new Date(),
      status: `failed`,
      view: { kind: `text`, text: BudgetExhausted, title: `Ошибка` },
    });
    const children = await tasks.listChildren(taskId);
    await Promise.all(
      children
        .filter(child => !Status.terminal(child.status))
        .map(async child => haltTree(userId, child.id, `cancelled`)),
    );
  };

  const settleBudget = async (userId: string, taskId: string) => {
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task === undefined) {
      return;
    }
    if (TaskLimits.budgetExceeded(task.spentRub, task.budgetRub) && !Status.halted(task.status)) {
      await failBudget(userId, taskId);
    }
    for (const parent of await ancestorTasks(userId, task.parentTaskId)) {
      if (TaskLimits.budgetExceeded(parent.spentRub, parent.budgetRub) && !Status.halted(parent.status)) {
        await failBudget(userId, parent.id);
      }
    }
  };

  const assertBudgetOpen = async (userId: string, taskId: string) => {
    if (await budgetBlocked(userId, taskId)) {
      await failBudget(userId, taskId);
      fail(BudgetExhausted);
    }
  };

  const balanceBlocked = async ({ directAi, userId }: Pick<DbTask, `directAi` | `userId`>) =>
    !directAi && billing !== undefined && (await billing.blocked(userId));

  const assertBalanceOpen = async (task: Pick<DbTask, `directAi` | `userId`>) => {
    if (await balanceBlocked(task)) {
      fail(BalanceBlocked);
    }
  };

  const recordCost = async (userId: string, taskId: string, cost: number) => {
    if (!Number.isFinite(cost) || cost <= 0) {
      return;
    }
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task === undefined) {
      return;
    }
    await withLock(`budget:${task.rootTaskId}`, async () => {
      await tasks.addCost(taskId, cost);
      await emitEvent(userId, taskId, `task.cost`, { costRub: cost });
      for (const parent of await ancestorTasks(userId, task.parentTaskId)) {
        await tasks.addCost(parent.id, cost);
        await emitEvent(userId, parent.id, `task.cost`, { costRub: cost });
      }
      if (!task.directAi && billing !== undefined) {
        await billing.debit(userId, cost);
      }
      await settleBudget(userId, taskId);
    });
  };

  const createNode = async (
    userId: string,
    row: DbTask,
    enabled?: EnabledModels,
    summary = false,
  ): Promise<TaskNode> => {
    const tasks = db.tasks(userId);
    const resolved = enabled ?? (await getModelSettings(userId)).enabledModels;
    const children = await tasks.listChildren(row.id);

    const [messages, humans, artifacts] = await Promise.all([
      summary ? [] : tasks.messages(row.id),
      tasks.listHumans(row.id),
      tasks.artifacts(row.id),
    ]);

    const childNodes = await Promise.all(children.map(async child => createNode(userId, child, resolved, summary)));
    const models = modelsOf(row, resolved);

    const node: TaskNode = {
      artifacts: artifacts.map(toArtifact),
      autonomy: autonomyOf(row.autonomy),
      budgetRub: row.budgetRub,
      children: childNodes,
      createdAt: iso(row.createdAt),
      currentStepId: row.currentStepId,
      finishedAt: row.finishedAt === null ? null : iso(row.finishedAt),
      goal: row.goal,
      humans: humans.map(toHuman),
      id: row.id,
      messages: messages.map(toMessage),
      model: models.chat ?? null,
      models,
      parentRunId: row.parentRunId,
      parentTaskId: row.parentTaskId,
      pluginId: row.flowId,
      projectId: row.projectId,
      rootTaskId: row.rootTaskId,
      spentRub: row.spentRub,
      status: statusOf(row.status),
      steps: asSteps(row.steps),
      title: row.title,
      updatedAt: iso(row.updatedAt),
      userId: row.userId,
      view: asView(row.view),
    };

    return { ...node, status: TaskTree.displayStatus(node) };
  };

  const recoverUser = async (userId: string) => {
    const pending = recoveries.get(userId);
    if (pending !== undefined) {
      await pending;

      return;
    }
    const work = (async () => {
      try {
        const tasks = db.tasks(userId);
        const roots = await tasks.listRoot();

        const walk = async (row: DbTask) => {
          const children = await tasks.listChildren(row.id);
          for (const child of children) {
            await walk(child);
          }
          if (live.has(row.id) || pendingFailures.has(row.id) || !Status.recoverable(row.status)) {
            return;
          }
          if (row.status === `waiting_human`) {
            const waiting = (await tasks.listHumans(row.id)).filter(human => human.status === `pending`);

            const hosted = (await tasks.listHumans(row.rootTaskId)).some(
              human => human.status === `pending` && human.sourceTaskId === row.id,
            );

            const childPending = await hasPendingDescendant(userId, row.id);
            if (waiting.length > 0 || hosted || childPending || (await hasActiveDescendant(userId, row.id))) {
              return;
            }
            await updateTask(userId, row.id, { finishedAt: null, status: `queued` });
          }
          await freezeModels(userId, row);
          void runTask(userId, row.id, { resume: true });
        };
        for (const root of roots) {
          await walk(root);
        }
      } catch (error) {
        recoveries.delete(userId);
        rethrow(error);
      }
    })();
    recoveries.set(userId, work);
    await work;
  };

  const hasPendingDescendant = async (userId: string, taskId: string): Promise<boolean> => {
    const tasks = db.tasks(userId);
    const children = await tasks.listChildren(taskId);
    for (const child of children) {
      const pending = (await tasks.listHumans(child.id)).some(human => human.status === `pending`);
      if (pending || (await hasPendingDescendant(userId, child.id))) {
        return true;
      }
    }
    const hosted = (await tasks.listHumans(taskId)).some(
      human => human.status === `pending` && human.sourceTaskId !== null && human.sourceTaskId !== taskId,
    );

    return hosted;
  };

  const resumeOrphanWaitingParent = async (userId: string, taskId: string) => {
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task?.parentTaskId === null || task?.parentTaskId === undefined) {
      return;
    }
    const parent = await tasks.find(task.parentTaskId);
    if (parent?.status !== `waiting_human` || live.has(parent.id)) {
      return;
    }
    const waiting = (await tasks.listHumans(parent.id)).some(human => human.status === `pending`);

    const hosted = (await tasks.listHumans(parent.rootTaskId)).some(
      human => human.status === `pending` && human.sourceTaskId === parent.id,
    );

    if (
      waiting ||
      hosted ||
      (await hasPendingDescendant(userId, parent.id)) ||
      (await hasActiveDescendant(userId, parent.id))
    ) {
      return;
    }
    await updateTask(userId, parent.id, { finishedAt: null, status: `queued` });
    await freezeModels(userId, parent);
    void runTask(userId, parent.id, { resume: true });
    await resumeOrphanWaitingParent(userId, parent.id);
  };

  const hasActiveDescendant = async (userId: string, taskId: string): Promise<boolean> => {
    const tasks = db.tasks(userId);
    const children = await tasks.listChildren(taskId);
    for (const child of children) {
      if (Status.terminal(child.status) || child.status === `paused`) {
        if (await hasActiveDescendant(userId, child.id)) {
          return true;
        }
      } else if (
        live.has(child.id) ||
        child.status === `queued` ||
        child.status === `running` ||
        child.status === `waiting_human` ||
        (await hasActiveDescendant(userId, child.id))
      ) {
        return true;
      }
    }

    return false;
  };

  const retryPendingFailures = async (userId: string) => {
    const pending = [...pendingFailures.entries()].filter(([, item]) => item.userId === userId);
    for (const [taskId, item] of pending) {
      await persistRunFailure(item.userId, taskId, item.epoch, item.message);
    }
  };

  const getTask = async (userId: string, taskId: string): Promise<TaskNode | undefined> => {
    await recoverUser(userId);
    await retryPendingFailures(userId);

    return getTaskWithoutRecover(userId, taskId);
  };

  const listBoard = async (userId: string, input: { before?: TaskBoardCursor; changed?: string[] } = {}) => {
    await recoverUser(userId);
    await retryPendingFailures(userId);
    const tasks = db.tasks(userId);
    const limit = 40;
    const { before, changed } = input;

    const [page, updates, settings] = await Promise.all([
      tasks.listRoot({
        before: before === undefined ? undefined : { ...before, createdAt: new Date(before.createdAt) },
        limit: limit + 1,
      }),
      before === undefined ? tasks.listBoardUpdates(changed ?? []) : [],
      getModelSettings(userId),
    ]);

    const rows = page.slice(0, limit);
    const last = rows.at(-1);

    const next =
      page.length <= limit || last === undefined ? undefined : { createdAt: iso(last.createdAt), id: last.id };

    const unique = new Map([...rows, ...updates].map(row => [row.id, row]));

    const nodes = await Promise.all(
      [...unique.values()].map(async row => createNode(userId, row, settings.enabledModels, true)),
    );

    return { next, tasks: nodes };
  };

  const getModelSettings = async (userId: string) => {
    const settings = await db.user(userId).settings.read();

    return { ...settings, enabledModels: AiModelChoice.normalizeEnabled(settings.enabledModels) };
  };

  const providerFor = ({ directAi, locale: taskLocale }: DbTask, { aiTunnelKey }: { aiTunnelKey: string }) => {
    if (!directAi) {
      return ai;
    }
    const key = aiTunnelKey.trim();
    if (key === `` || aiForKey === undefined) {
      return fail(
        (taskLocale ?? locale) === `en`
          ? `Add your AI Tunnel key in settings to run this direct-mode task.`
          : `Укажите ключ AI Tunnel в настройках, чтобы выполнить задачу в прямом режиме.`,
      );
    }

    return aiForKey(key);
  };

  const preferenceOf = (settings: Awaited<ReturnType<typeof getModelSettings>>, purpose: ModelPurpose) => {
    if (purpose === `chat`) {
      return settings.llmChatModel;
    }
    if (purpose === `image`) {
      return settings.llmImageModel;
    }
    if (purpose === `vision`) {
      return settings.llmVisionModel;
    }
    if (purpose === `webSearch`) {
      return settings.llmWebSearchModel;
    }

    return settings.llmSpeechRecognitionModel;
  };

  const assertChoice = (purpose: ModelPurpose, id: string, enabled: EnabledModels) => {
    if (!AiModelChoice.purposes.includes(purpose)) {
      fail(`invalid model purpose`);
    }
    if (!AiModelChoice.candidates(purpose).some(item => item.name === id)) {
      fail(`unknown model`);
    }
    if (!allowedId(purpose, enabled, id)) {
      fail(`model is not enabled`);
    }
  };

  const snapshotForCreate = async (userId: string, input: CreateTaskInput): Promise<TaskModels> => {
    const settings = await getModelSettings(userId);
    const { enabledModels: enabled } = settings;
    const requested: TaskModels = { ...input.models };
    const alias = input.model?.trim() ?? ``;
    if (alias !== ``) {
      if (requested.chat !== undefined && requested.chat !== alias) {
        return fail(`model conflict`);
      }
      requested.chat = alias;
    }

    for (const purpose of AiModelChoice.purposes) {
      const id = requested[purpose];
      if (id !== undefined) {
        assertChoice(purpose, id, enabled);
      }
    }

    return fillMissing(requested, enabled, purpose => preferenceOf(settings, purpose));
  };

  const snapshotInherited = async (userId: string, inherited: TaskModels): Promise<TaskModels> => {
    const settings = await getModelSettings(userId);
    const { enabledModels: enabled } = settings;
    for (const purpose of AiModelChoice.purposes) {
      const id = inherited[purpose];
      if (id !== undefined) {
        assertChoice(purpose, id, enabled);
      }
    }

    return fillMissing(inherited, enabled);
  };

  const freezeModels = async (userId: string, row: DbTask) => {
    if (asModels(row.models) !== undefined) {
      return row;
    }
    const settings = await getModelSettings(userId);
    const models = modelsOf(row, settings.enabledModels);

    return updateTask(userId, row.id, { model: models.chat ?? null, models });
  };

  const resolveTaskModel = (
    task: DbTask,
    purpose: ModelPurpose,
    settings: Awaited<ReturnType<typeof getModelSettings>>,
  ) => {
    const snapshot = modelsOf(task, settings.enabledModels);
    const chosen = snapshot[purpose];
    if (chosen !== undefined && allowedId(purpose, settings.enabledModels, chosen)) {
      return { id: chosen };
    }
    const replacement = AiModelChoice.resolve({ enabled: settings.enabledModels, purpose });
    if (replacement === undefined) {
      return fail(missingModelMessage(purpose, chosen));
    }

    return chosen === undefined || chosen === replacement
      ? { id: replacement }
      : { id: replacement, replacedFrom: chosen };
  };

  const ensureTaskModel = async (
    userId: string,
    task: DbTask,
    purpose: ModelPurpose,
    settings: Awaited<ReturnType<typeof getModelSettings>>,
  ) => {
    const resolved = resolveTaskModel(task, purpose, settings);
    if (resolved.replacedFrom === undefined) {
      return resolved.id;
    }
    const models = { ...modelsOf(task, settings.enabledModels), [purpose]: resolved.id };
    await updateTask(userId, task.id, {
      model: purpose === `chat` ? resolved.id : (models.chat ?? task.model),
      models,
    });
    await db
      .tasks(userId)
      .addMessage(task.id, `assistant`, replacedModelMessage(purpose, resolved.replacedFrom, resolved.id));
    await emitEvent(userId, task.id, `task.updated`, {
      model: resolved.id,
      purpose,
      replacedFrom: resolved.replacedFrom,
    });

    return resolved.id;
  };

  const inheritableModels = async (userId: string, parent: DbTask) => {
    const settings = await getModelSettings(userId);
    let currentParent = await freezeModels(userId, parent);
    const models: TaskModels = {};
    for (const purpose of AiModelChoice.purposes) {
      try {
        models[purpose] = await ensureTaskModel(userId, currentParent, purpose, settings);
        currentParent = (await current(userId, parent.id)) ?? currentParent;
      } catch (error) {
        if (purpose === `chat`) {
          return rethrow(error);
        }
      }
    }

    return models;
  };

  const enabledPluginIds = async (userId: string) => {
    const settings = await getModelSettings(userId);

    const enabled = new Set(
      plugins
        .filter(plugin => plugin.manifest.required === true || settings.enabledPlugins.includes(plugin.manifest.id))
        .map(plugin => plugin.manifest.id),
    );

    return enabled;
  };

  const listPlugins = async (userId: string): Promise<TaskPluginInfo[]> => {
    const enabled = await enabledPluginIds(userId);

    return plugins.map(plugin => ({ ...plugin.manifest, enabled: enabled.has(plugin.manifest.id) }));
  };

  const boundName = (id: string, name: string | undefined) => {
    if (name !== undefined && name !== id) {
      fail(`unknown model`);
    }
  };

  const bindChat = async (userId: string, task: DbTask) => {
    const settings = await getModelSettings(userId);
    const latest = (await current(userId, task.id)) ?? task;
    const id = await ensureTaskModel(userId, latest, `chat`, settings);
    const model = providerFor(latest, settings).chat(id);
    boundName(id, model.name);

    return model;
  };

  const agentHistory = async (userId: string, taskId: string, chatModel: AiChatModel) => {
    const supportsImages = chatModel.capabilities.input.includes(`image`);

    return (await db.tasks(userId).messages(taskId))
      .filter(message => message.role === `user` || message.role === `assistant`)
      .slice(-12)
      .map(message => agentMessage(message, supportsImages));
  };

  const assertAttachmentAllowed = async (task: DbTask, epoch: number) => {
    await assertBudgetOpen(task.userId, task.id);
    await assertBalanceOpen(task);
    if (epochOf(task.id) !== epoch) {
      fail(`Задача остановлена`);
    }
  };

  const transcribeAttachment = async (
    userId: string,
    task: DbTask,
    epoch: number,
    attachment: TaskAttachment,
  ): Promise<TaskAttachment> => {
    const { dataUrl, mime, name } = attachment;
    const cleaned = { ...attachment, dataUrl: undefined };
    if (dataUrl === undefined) {
      return cleaned;
    }
    const prefix = /^data:(?:audio\/[\w+\-.]+|application\/octet-stream);base64,/u.exec(dataUrl)?.[0];
    if (prefix === undefined) {
      return fail(`Некорректный аудиофайл: ${name}`);
    }
    const file = new File([Uint8Array.fromBase64(dataUrl.slice(prefix.length))], name, { type: mime });
    const settings = await getModelSettings(userId);
    const modelId = await ensureTaskModel(userId, task, `speechRecognition`, settings);
    const model = providerFor(task, settings).speech(modelId);
    boundName(modelId, model.name);
    await assertAttachmentAllowed(task, epoch);
    const { cost, text } = await model.transcribe({ file });
    await recordCost(userId, task.id, cost);

    return { ...cleaned, text: text.trim() || undefined };
  };

  const prepareNewAttachments = async (
    userId: string,
    task: DbTask,
    content: string,
    attachments: readonly TaskAttachment[],
  ) => {
    const epoch = epochOf(task.id);
    const cleaned: TaskAttachment[] = [];
    for (const attachment of attachments) {
      cleaned.push(
        isAudioAttachment(attachment) ? await transcribeAttachment(userId, task, epoch, attachment) : attachment,
      );
    }
    const images = cleaned.filter(attachment => isImageAttachment(attachment) && (attachment.analysis ?? ``) === ``);
    if (images.length === 0 || pluginMap.get(task.flowId)?.handlesImages === true) {
      return cleaned;
    }
    const chatModel = await bindChat(userId, task);
    if (chatModel.capabilities.input.includes(`image`)) {
      return cleaned;
    }
    const settings = await getModelSettings(userId);
    const latest = (await current(userId, task.id)) ?? task;
    let visionId: string;
    try {
      visionId = await ensureTaskModel(userId, latest, `vision`, settings);
    } catch (error) {
      const reason = error instanceof Error ? error.message : missingModelMessage(`vision`);

      return fail(`${reason} Текстовая модель не будет подставлена вместо анализа изображений.`, error);
    }
    const vision = providerFor(latest, settings).vision(visionId);
    boundName(visionId, vision.name);
    if (!vision.capabilities.input.includes(`image`)) {
      return fail(
        `Модель ${visionId} не принимает изображения. Текстовая модель не будет подставлена вместо анализа изображений.`,
      );
    }
    const prompt = content.trim() === `` ? `Опиши изображение.` : content;
    const analyzed = new Map<TaskAttachment, string>();
    for (const image of images) {
      if (image.dataUrl !== undefined) {
        await assertAttachmentAllowed(task, epoch);
        const session = AiVision.completions(vision, { prompt, url: image.dataUrl });
        const answer = await session.assistant();
        await recordCost(userId, task.id, await session.cost());
        analyzed.set(image, answer.content.trim());
      }
    }

    return cleaned.map(attachment => {
      if (!isImageAttachment(attachment)) {
        return attachment;
      }
      const analysis = analyzed.get(attachment);

      return analysis === undefined || analysis === `` ? attachment : { ...attachment, analysis };
    });
  };

  const updateView = async (userId: string, taskId: string, view: TaskView, epoch = epochOf(taskId)) => {
    if (await staleRun(userId, taskId, epoch)) {
      return;
    }
    await updateTask(userId, taskId, { view });
  };

  const setStatus = async (
    userId: string,
    taskId: string,
    status: TaskStatus,
    view?: TaskView,
    epoch = epochOf(taskId),
  ) => {
    await withLock(`state:${taskId}`, async () => {
      const row = await current(userId, taskId);
      if (row === undefined || Status.halted(row.status) || epochOf(taskId) !== epoch) {
        return;
      }
      await updateTask(userId, taskId, {
        ...(Status.terminal(status) && { finishedAt: new Date() }),
        status,
        ...(view !== undefined && { view }),
      });
    });
  };

  const markWaiting = async (userId: string, taskId: string) => {
    const tasks = db.tasks(userId);
    let currentId: null | string = taskId;
    while (currentId !== null && currentId !== ``) {
      const id: string = currentId;
      currentId = await withLock(`state:${id}`, async () => {
        const row = await tasks.find(id);
        if (row === undefined || Status.halted(row.status)) {
          return null;
        }
        await updateTask(userId, id, { status: `waiting_human` });

        return row.parentTaskId;
      });
    }
  };

  const releaseWaiting = async (userId: string, taskId: string) => {
    const tasks = db.tasks(userId);
    const row = await tasks.find(taskId);
    if (row === undefined) {
      return;
    }
    const root = (await tasks.find(row.rootTaskId)) ?? row;
    const tree = await createNode(userId, root, undefined, true);
    const blocked = new Set<string>();
    for (const request of TaskTree.pendingInTree(tree)) {
      const sourceId = request.sourceTaskId ?? request.taskId;
      blocked.add(sourceId);
      for (const parent of await ancestorTasks(userId, sourceId)) {
        blocked.add(parent.id);
      }
    }
    let currentId: null | string = taskId;
    while (currentId !== null && currentId !== ``) {
      const id: string = currentId;
      currentId = await withLock(`state:${id}`, async () => {
        const item = await tasks.find(id);
        if (item === undefined || Status.halted(item.status) || blocked.has(id)) {
          return null;
        }
        if (item.status === `waiting_human`) {
          await updateTask(userId, id, { status: `running` });
        }

        return item.parentTaskId;
      });
    }
  };

  const askHuman = async ({
    autonomy,
    epoch,
    options = [],
    question,
    taskId,
    userId,
  }: {
    autonomy: TaskAutonomy;
    epoch: number;
    options?: string[];
    question: string;
    taskId: string;
    userId: string;
  }): Promise<string> => {
    if (autonomy === `auto`) {
      return `Автономный режим: прими разумное решение самостоятельно и продолжай без вопроса пользователю.`;
    }
    const deferred = Promise.withResolvers<Record<string, unknown>>();

    const request = await withLock(`state:${taskId}`, async () => {
      const task = await current(userId, taskId);
      if (task === undefined || Status.halted(task.status) || epochOf(taskId) !== epoch) {
        return undefined;
      }
      const created = await db
        .tasks(userId)
        .addHuman({
          kind: `question`,
          options,
          question,
          sourceRunId: taskId,
          sourceTaskId: taskId,
          taskId: task.rootTaskId,
        });
      waiters.set(created.id, deferred);

      return created;
    });
    if (request === undefined) {
      return JSON.stringify({ cancelled: true });
    }
    await markWaiting(userId, taskId);
    await emitEvent(userId, request.taskId, `human.requested`, {
      question,
      requestId: request.id,
      sourceTaskId: taskId,
    });
    const answer = await deferred.promise;
    waiters.delete(request.id);
    if ((await staleRun(userId, taskId, epoch)) || answer[`cancelled`] === true) {
      return JSON.stringify({ cancelled: true });
    }
    await releaseWaiting(userId, taskId);

    return JSON.stringify(answer);
  };

  const answerHuman = async (userId: string, requestId: string, answer: Record<string, unknown>) => {
    const tasks = db.tasks(userId);
    const request = await tasks.findHuman(requestId);
    if (request?.status !== `pending`) {
      return fail(`human request not found`);
    }
    const host = await tasks.find(request.taskId);
    if (host === undefined) {
      return fail(`task not found`);
    }
    const askingId = request.sourceTaskId ?? request.taskId;
    const asking = (await tasks.find(askingId)) ?? host;
    if (Status.halted(asking.status) || Status.halted(host.status)) {
      return fail(`task is not waiting for an answer`);
    }
    if (!Status.canAnswer(asking.status) && !Status.canAnswer(host.status)) {
      return fail(`task is not waiting for an answer`);
    }
    const updated = await tasks.answerHuman(requestId, answer);
    if (updated === undefined) {
      return fail(`human request not found`);
    }
    const deferred = waiters.get(requestId);
    waiters.delete(requestId);
    deferred?.resolve(answer);
    await emitEvent(userId, request.taskId, `human.answered`, { answer, requestId });
    if (asking.id !== request.taskId) {
      await emitEvent(userId, asking.id, `human.answered`, { answer, requestId });
    }
    if (deferred === undefined) {
      await tasks.addMessage(asking.id, `user`, answerText(answer));
      await releaseWaiting(userId, asking.id);
      void runTask(userId, asking.id, { resume: true });
    }

    return { ...updated, answer };
  };

  const resolvePlugin = async (userId: string, input: TaskPluginMatchInput & { pluginId?: string }) => {
    const enabled = await enabledPluginIds(userId);
    const enabledPlugins = plugins.filter(plugin => enabled.has(plugin.manifest.id));
    if (input.pluginId !== undefined && input.pluginId !== ``) {
      const plugin = pluginMap.get(input.pluginId);
      if (plugin === undefined) {
        return fail(`Плагин не найден: ${input.pluginId}`);
      }
      if (!enabled.has(plugin.manifest.id)) {
        return fail(`Плагин выключен в настройках: ${input.pluginId}`);
      }

      return plugin;
    }
    let best: undefined | { plugin: TaskServerPlugin; score: number };
    for (const plugin of enabledPlugins) {
      const score = plugin.match === undefined ? 0 : await plugin.match(input);
      if (score > 0 && (best === undefined || score > best.score)) {
        best = { plugin, score };
      }
    }
    if (best === undefined) {
      return fail(`Нет включённого плагина, который умеет выполнять такие задачи`);
    }

    return best.plugin;
  };

  const createAgentClient = (
    userId: string,
    task: DbTask,
    epoch: number,
    onText?: (text: string) => void,
  ): AgentClient => ({
    chatStream: async stream => {
      let text = ``;
      for await (const chunk of stream) {
        text += chunk;
      }
      if (text.trim() !== ``) {
        onText?.(text);
      }
    },
    reasoningStream: async stream => {
      for await (const _chunk of stream) {
        // Reasoning is intentionally not streamed as a primary UI surface.
      }
    },
    thinking: (label, done) => {
      if (label.trim() !== ``) {
        void withLock(`state:${task.id}`, async () => {
          const latest = await current(userId, task.id);
          if (latest?.status === `running` && asView(latest.view).kind === `progress`) {
            await updateView(userId, task.id, { kind: `progress`, title: label }, epoch);
          }
        });
      }
      done.resolve({ label });
    },
    tool: part => {
      if (part.label.trim() !== ``) {
        void emitEvent(userId, task.id, `task.tool`, { callId: part.callId, label: part.label });
      }
    },
  });

  const drainInbox = (taskId: string) => {
    const run = live.get(taskId);
    if (run?.appendUserText === undefined) {
      return;
    }
    for (const item of run.inbox.splice(0)) {
      run.appendUserText(item);
    }
  };

  const runAgent = async (
    userId: string,
    taskId: string,
    epoch: number,
    input: Parameters<TaskPluginContext[`runAgent`]>[0],
  ) => {
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task === undefined) {
      return fail(`task not found`);
    }
    await assertBudgetOpen(userId, taskId);
    await assertBalanceOpen(task);
    if (await staleRun(userId, taskId, epoch)) {
      return { answer: ``, messages: [], stopped: true };
    }
    const chatModel = await bindChat(userId, task);

    const history = await withLock(`state:${taskId}`, async () => {
      const messages = await agentHistory(userId, taskId, chatModel);
      const slot = live.get(taskId);
      if (slot?.epoch === epoch) {
        // Earlier clarifications are already in the persisted history.
        slot.inbox.length = 0;
      }

      return messages;
    });

    let lastText = ``;

    const client = createAgentClient(userId, task, epoch, text => {
      lastText = text;
      input.onText?.(text);
    });

    const tools = input.tools;
    const settings = await getModelSettings(userId);

    const agent = Agent({
      chatModel,
      locale: task.locale ?? locale,
      maxRounds: input.maxRounds ?? 16,
      onCost: async cost => recordCost(userId, taskId, cost),
      reasoningEffort: settings.llmReasoningEffort,
      systemPrompt: input.systemPrompt,
      tools: typeof tools === `function` ? tools : () => tools ?? {},
    });

    const started = (await current(userId, taskId)) ?? task;
    if (await staleRun(userId, taskId, epoch)) {
      return { answer: ``, messages: [], stopped: true };
    }
    const run = agent.start(history.length === 0 ? [{ content: started.goal, role: `user` }] : history, client);
    const slot = live.get(taskId);
    if (slot?.epoch === epoch) {
      const supportsImages = chatModel.capabilities.input.includes(`image`);
      slot.appendUserText = message => {
        const userMessage = agentMessage(message, supportsImages);
        if (userMessage.role === `user`) {
          agent.appendUserText(userMessage.content);
        }
      };
      slot.stop = () => {
        run.stop();
      };
      drainInbox(taskId);
    } else {
      run.stop();
    }
    const result = await run.done;
    if (slot?.epoch === epoch) {
      slot.appendUserText = undefined;
    }
    const latest = await tasks.find(taskId);
    if (
      latest === undefined ||
      Status.halted(latest.status) ||
      result.reason === `stopped` ||
      epochOf(taskId) !== epoch
    ) {
      return { answer: ``, messages: result.messages, stopped: true };
    }
    if (result.reason === `failed` || result.error !== undefined) {
      return rethrow(result.error instanceof Error ? result.error : new Error(`Не удалось выполнить задачу`));
    }

    const answer = textOfLastAssistant(result.messages) || lastText || `Готово.`;
    const message = await tasks.addMessage(taskId, `assistant`, answer);
    await emitEvent(userId, taskId, `message.done`, { messageId: message.id });

    return { answer, messages: result.messages, stopped: false };
  };

  const beginPaidRun = async (userId: string, taskId: string, epoch: number) => {
    await assertBudgetOpen(userId, taskId);
    const task = await current(userId, taskId);
    if (task === undefined) {
      return fail(`task not found`);
    }
    await assertBalanceOpen(task);
    await assertRunOpen(userId, taskId, epoch);
    const settings = await getModelSettings(userId);

    return { settings, task };
  };

  const generateImage = async (
    userId: string,
    taskId: string,
    epoch: number,
    input: Parameters<TaskPluginContext[`generateImage`]>[0],
  ) => {
    const { settings, task } = await beginPaidRun(userId, taskId, epoch);
    const imageId = await ensureTaskModel(userId, task, `image`, settings);
    const model = providerFor(task, settings).image(imageId);
    boundName(imageId, model.name);
    await assertRunOpen(userId, taskId, epoch);
    const images = input.sourceUrls?.map(sourceImage) ?? [];
    if (images.length > 0) {
      const { input: accepted } = model.capabilities;
      if (!accepted.includes(`image`)) {
        return fail(`Для правок выберите модель с поддержкой изображений`);
      }
    }
    const options = { prompt: input.prompt, quality: settings.llmImageQuality };
    const result = images.length > 0 ? await model.edit({ ...options, images }) : await model.generate(options);
    await recordCost(userId, taskId, result.cost);
    const mime = imageMime(result.bytes);
    const url = imageDataUrl(result.bytes, mime);

    const row = await db
      .tasks(userId)
      .addArtifact({
        kind: `image`,
        metadata: { prompt: input.prompt },
        mime,
        taskId,
        text: input.caption ?? input.prompt,
        title: input.title ?? firstLine(input.prompt, 40),
        url,
      });

    const artifact = toArtifact(row);
    await emitEvent(userId, taskId, `artifact.created`, { artifactId: artifact.id, kind: artifact.kind });
    if (await haltedNow(userId, taskId)) {
      return fail((await budgetBlocked(userId, taskId)) ? BudgetExhausted : `Задача остановлена`);
    }

    return { artifact, url };
  };

  const webSearch = async (userId: string, taskId: string, epoch: number, query: string) => {
    const { settings, task } = await beginPaidRun(userId, taskId, epoch);
    const searchId = await ensureTaskModel(userId, task, `webSearch`, settings);
    const model = providerFor(task, settings).webSearch(searchId);
    boundName(searchId, model.name);
    await assertRunOpen(userId, taskId, epoch);
    const session = model.completions({
      messages: [
        {
          content: `Search the web and answer in the user's language. Be concise. Include source links where possible. Do not invent URLs.`,
          role: `system`,
        },
        { content: query, role: `user` },
      ],
      webSearch: true,
    });

    const answer = await session.assistant();
    await recordCost(userId, taskId, await session.cost());
    if (await haltedNow(userId, taskId)) {
      return fail((await budgetBlocked(userId, taskId)) ? BudgetExhausted : `Задача остановлена`);
    }

    return answer.content;
  };

  const createTaskRecord = async (
    userId: string,
    input: CreateTaskInput,
    plugin: TaskServerPlugin,
    parent?: { directAi: boolean; models?: TaskModels; parentRunId: string; parentTaskId: string; rootTaskId: string },
  ): Promise<TaskNode> => {
    const goal = input.goal.trim();
    const tasks = db.tasks(userId);
    const { aiTunnelDirect, aiTunnelKey } = await getModelSettings(userId);
    const directAi = parent?.directAi ?? (aiTunnelDirect && aiTunnelKey.trim() !== ``);

    const models =
      parent?.models === undefined
        ? await snapshotForCreate(userId, input)
        : await snapshotInherited(userId, parent.models);

    const row = await tasks.create({
      autonomy: input.autonomy ?? `auto`,
      directAi,
      flowId: plugin.manifest.id,
      goal,
      locale: input.locale ?? locale,
      model: models.chat ?? null,
      models,
      ...(parent !== undefined && {
        parentRunId: parent.parentRunId,
        parentTaskId: parent.parentTaskId,
        rootTaskId: parent.rootTaskId,
      }),
      projectId: input.projectId,
      status: `queued`,
      steps: stepsForPlugin(plugin),
      title: input.title?.trim() === undefined || input.title.trim() === `` ? firstLine(goal) : input.title.trim(),
    });
    try {
      const attachments = await prepareNewAttachments(userId, row, goal, input.attachments ?? []);
      await tasks.addMessage(row.id, `user`, goal, attachments);
    } catch (error) {
      const message = error instanceof Error ? error.message : `Не удалось обработать вложения`;
      await tasks.addMessage(row.id, `assistant`, message);
      await updateTask(userId, row.id, {
        finishedAt: new Date(),
        status: `failed`,
        view: { kind: `text`, text: message, title: `Ошибка` },
      });

      return rethrow(error);
    }
    await emitEvent(userId, row.id, `task.created`, {});

    return createNode(userId, row);
  };

  const buildContext = async (
    userId: string,
    taskId: string,
    epoch: number,
    previousResult: TaskView,
  ): Promise<TaskPluginContext | undefined> => {
    const tasks = db.tasks(userId);
    const task = await tasks.find(taskId);
    if (task === undefined) {
      return undefined;
    }
    const enabled = await enabledPluginIds(userId);
    const lineage = new Set((await ancestorTasks(userId, task.parentTaskId)).map(row => row.flowId));

    const delegates = plugins
      .filter(
        ({ acceptsDelegation, manifest }) =>
          acceptsDelegation !== undefined &&
          enabled.has(manifest.id) &&
          !lineage.has(manifest.id) &&
          (manifest.id !== task.flowId || (acceptsDelegation === `generalist` && task.parentTaskId === null)),
      )
      .map(({ manifest }) => ({
        description: (manifest.locales?.[task.locale ?? locale] ?? manifest).description,
        id: manifest.id,
      }));

    if (task.projectId !== null) {
      assertLocalProject();
    }
    const projectRow = task.projectId === null ? undefined : await tasks.findProject(task.projectId);

    const project: TaskPluginProject | undefined =
      projectRow === undefined ? undefined : { id: projectRow.id, name: projectRow.name, root: projectRow.localPath };

    return {
      addArtifact: async input => {
        if (await staleRun(userId, taskId, epoch)) {
          return fail(`Задача остановлена`);
        }
        const row = await tasks.addArtifact({ ...input, taskId });
        const artifact = toArtifact(row);
        await emitEvent(userId, taskId, `artifact.created`, { artifactId: artifact.id, kind: artifact.kind });

        return artifact;
      },
      addMessage: async (role, content, attachments = []) => {
        if (await staleRun(userId, taskId, epoch)) {
          return fail(`Задача остановлена`);
        }
        const row = await tasks.addMessage(taskId, role, content, attachments);
        await emitEvent(userId, taskId, `message.done`, { messageId: row.id });

        return toMessage(row);
      },
      askHuman: async (question, options) => {
        const latest = await tasks.find(taskId);
        const autonomy = autonomyOf(latest?.autonomy ?? `auto`);

        return askHuman({ autonomy, epoch, options, question, taskId, userId });
      },
      chatModel: async () => {
        await assertBudgetOpen(userId, taskId);
        await assertRunOpen(userId, taskId, epoch);
        const latest = await tasks.find(taskId);
        if (latest === undefined) {
          return fail(`task not found`);
        }
        await assertBalanceOpen(latest);
        const model = await bindChat(userId, latest);
        await assertRunOpen(userId, taskId, epoch);

        return model;
      },
      delegate: async input => {
        try {
          const child = await withLock(`delegate:${userId}`, async () => {
            const parent = await tasks.find(taskId);
            if (parent === undefined || Status.halted(parent.status) || epochOf(taskId) !== epoch) {
              return { error: `Задача остановлена` };
            }
            if (await budgetBlocked(userId, taskId)) {
              await failBudget(userId, taskId);

              return { error: BudgetExhausted };
            }
            const ancestors = await ancestorTasks(userId, parent.parentTaskId);
            const children = await tasks.listChildren(taskId);
            const userChildCount = await tasks.countOpenChildren();
            const refusal = TaskLimits.delegateRefusal(ancestors.length, children.length, userChildCount);
            if (refusal !== undefined) {
              return { error: refusal };
            }
            try {
              const plugin = await resolvePlugin(userId, {
                autonomy: input.autonomy ?? autonomyOf(parent.autonomy),
                goal: input.goal,
                pluginId: input.pluginId,
                ...(parent.projectId !== null && { projectId: parent.projectId }),
              });

              const models = await inheritableModels(userId, parent);

              return await createTaskRecord(
                userId,
                {
                  autonomy: input.autonomy ?? autonomyOf(parent.autonomy),
                  goal: input.goal,
                  locale: parent.locale ?? locale,
                  ...(parent.projectId !== null && { projectId: parent.projectId }),
                  ...(input.title !== undefined && { title: input.title }),
                },
                plugin,
                {
                  directAi: parent.directAi,
                  models,
                  parentRunId: taskId,
                  parentTaskId: taskId,
                  rootTaskId: parent.rootTaskId,
                },
              );
            } catch (error) {
              return { error: error instanceof Error ? error.message : `Не удалось создать дочернюю задачу.` };
            }
          });
          if (`error` in child) {
            return child;
          }
          const parent = await tasks.find(taskId);
          if (parent === undefined) {
            return undefined;
          }
          await emitEvent(userId, parent.rootTaskId, `subtask.created`, { childId: child.id, parentTaskId: taskId });
          await runTask(userId, child.id);
          const finished = await getTaskWithoutRecover(userId, child.id);
          await emitEvent(userId, parent.rootTaskId, `subtask.finished`, {
            childId: child.id,
            status: finished?.status ?? `failed`,
          });

          return finished;
        } catch (error) {
          return { error: error instanceof Error ? error.message : `Не удалось создать дочернюю задачу.` };
        }
      },
      delegates,
      generateImage: async input => generateImage(userId, taskId, epoch, input),
      getTask: async () => getTaskWithoutRecover(userId, taskId),
      locale: task.locale ?? locale,
      ...(previousResult.data !== undefined && { previousResult }),
      ...(project !== undefined && { project }),
      recordCost: async cost => recordCost(userId, taskId, cost),
      runAgent: async input => runAgent(userId, taskId, epoch, input),
      setStatus: async (status, view) => {
        await setStatus(userId, taskId, status, view, epoch);
      },
      setStep: async (id, status, detail) => {
        if (await staleRun(userId, taskId, epoch)) {
          return;
        }
        const latest = await tasks.find(taskId);
        const steps = asSteps(latest?.steps);

        const next: TaskStep[] = steps.map(step =>
          step.id === id ? { ...step, detail: detail ?? step.detail, status } : step,
        );
        await updateTask(userId, taskId, {
          currentStepId: status === `running` ? id : (next.find(step => step.status === `running`)?.id ?? null),
          steps: next,
        });
      },
      setSteps: async steps => {
        if (await staleRun(userId, taskId, epoch)) {
          return;
        }
        await updateTask(userId, taskId, {
          currentStepId: steps.find(step => step.status === `running`)?.id ?? null,
          steps: [...steps],
        });
      },
      setView: async view => {
        await withLock(`state:${taskId}`, async () => updateView(userId, taskId, view, epoch));
      },
      taskId,
      userId,
      webSearch: async query => webSearch(userId, taskId, epoch, query),
    };
  };

  const getTaskWithoutRecover = async (userId: string, taskId: string): Promise<TaskNode | undefined> => {
    const row = await db.tasks(userId).find(taskId);

    return row === undefined ? undefined : createNode(userId, row);
  };

  const persistAttempts = 3;

  const reportStatusLoss = async (userId: string, taskId: string) => {
    const payload = { reason: `status.persist.failed` };
    try {
      const event = await db.tasks(userId).addEvent(taskId, `task.updated`, payload);
      publish(userId, toEvent(event));
    } catch {
      publish(userId, {
        createdAt: iso(new Date()),
        id: crypto.randomUUID(),
        payload,
        seq: 0,
        taskId,
        type: `task.updated`,
      });
    }
  };

  const persistRunFailure = async (userId: string, taskId: string, epoch: number, message: string) => {
    if (persistingFailures.has(taskId)) {
      return;
    }
    persistingFailures.add(taskId);
    try {
      const tasks = db.tasks(userId);
      if (epochOf(taskId) !== epoch) {
        pendingFailures.delete(taskId);

        return;
      }
      try {
        const latest = await tasks.find(taskId);
        if (latest === undefined || Status.halted(latest.status) || latest.status === `waiting_human`) {
          pendingFailures.delete(taskId);

          return;
        }
        if (!pendingFailures.has(taskId)) {
          try {
            await tasks.addMessage(taskId, `assistant`, message);
          } catch {
            // Status is stored even if the error message cannot be written.
          }
        }
      } catch {
        // Continue to the status write if the task row cannot be read yet.
      }
      pendingFailures.set(taskId, { epoch, message, reported: pendingFailures.get(taskId)?.reported, userId });
      const writeFailedStatus = async () => {
        const latest = await tasks.find(taskId);
        if (latest === undefined || Status.halted(latest.status) || latest.status === `waiting_human`) {
          pendingFailures.delete(taskId);

          return true;
        }
        await setStatus(userId, taskId, `failed`, { kind: `text`, text: message, title: `Ошибка` }, epoch);
        const stored = await tasks.find(taskId);
        if (stored === undefined || (stored.status !== `failed` && !Status.halted(stored.status))) {
          return false;
        }
        pendingFailures.delete(taskId);
        if (stored.status === `failed`) {
          await resumeOrphanWaitingParent(userId, taskId);
        }

        return true;
      };
      for (let attempt = 0; attempt < persistAttempts; attempt += 1) {
        if (epochOf(taskId) !== epoch) {
          pendingFailures.delete(taskId);

          return;
        }
        try {
          if (await writeFailedStatus()) {
            return;
          }
        } catch {
          // Retry the status write on the next bounded attempt.
        }
      }
      if (epochOf(taskId) === epoch) {
        const alreadyReported = pendingFailures.get(taskId)?.reported === true;
        pendingFailures.set(taskId, { epoch, message, reported: true, userId });
        if (!alreadyReported) {
          await reportStatusLoss(userId, taskId);
        }
      }
    } finally {
      persistingFailures.delete(taskId);
    }
  };

  const finishRun = async (userId: string, taskId: string, epoch: number) => {
    if (epochOf(taskId) !== epoch) {
      return;
    }
    const tasks = db.tasks(userId);
    const latest = await tasks.find(taskId);
    if (latest === undefined || !Status.canFinish(latest.status)) {
      return;
    }
    await settleBudget(userId, taskId);
    const finished = await withLock(`state:${taskId}`, async () => {
      const settled = await tasks.find(taskId);
      if (epochOf(taskId) !== epoch || settled === undefined || !Status.canFinish(settled.status)) {
        return false;
      }
      if ((live.get(taskId)?.inbox.length ?? 0) > 0) {
        live.delete(taskId);
        void runTask(userId, taskId, { resume: true });

        return false;
      }
      const view = asView(settled.view);
      await updateTask(userId, taskId, {
        currentStepId: null,
        finishedAt: new Date(),
        status: `done`,
        view: view.kind !== `` && view.kind !== `progress` ? view : { kind: `text`, text: `Готово.`, title: `Готово` },
      });

      return true;
    });
    if (!finished) {
      return;
    }
    await resumeOrphanWaitingParent(userId, taskId);
  };

  const runTask = async (userId: string, taskId: string, options: { resume?: boolean } = {}) => {
    try {
      const claimed = await withLock(`run:${taskId}`, () => {
        if (live.has(taskId)) {
          return undefined;
        }
        const epoch = epochOf(taskId);
        const slot: LiveRun = { epoch, inbox: [], stop: () => undefined };
        live.set(taskId, slot);

        return slot;
      });
      if (claimed === undefined) {
        return;
      }
      const { epoch } = claimed;
      const tasks = db.tasks(userId);
      try {
        const found = await tasks.find(taskId);
        if (found === undefined || Status.halted(found.status) || found.status === `waiting_human`) {
          return;
        }
        const task = await freezeModels(userId, found);
        if (await budgetBlocked(userId, taskId)) {
          await failBudget(userId, taskId);

          return;
        }
        if (await balanceBlocked(task)) {
          await tasks.addMessage(taskId, `assistant`, BalanceBlocked);
          await setStatus(userId, taskId, `failed`, { kind: `text`, text: BalanceBlocked, title: `Ошибка` }, epoch);

          return;
        }
        const plugin = pluginMap.get(task.flowId);
        if (plugin === undefined) {
          const message = `Плагин не найден: ${task.flowId}`;
          await tasks.addMessage(taskId, `assistant`, message);
          await setStatus(userId, taskId, `failed`, { kind: `text`, text: message, title: `Ошибка` }, epoch);

          return;
        }
        const started = await withLock(`state:${taskId}`, async () => {
          if (await staleRun(userId, taskId, epoch)) {
            return false;
          }
          await updateTask(userId, taskId, {
            status: `running`,
            ...(options.resume !== true && {
              currentStepId: null,
              steps: stepsForPlugin(plugin),
              view: { kind: `progress`, title: `Начинаю работу` },
            }),
          });

          return true;
        });
        if (!started) {
          return;
        }
        const context = await buildContext(userId, taskId, epoch, asView(task.view));
        if (context === undefined || (await staleRun(userId, taskId, epoch))) {
          return;
        }
        await plugin.run(context);
        await finishRun(userId, taskId, epoch);
      } catch (error) {
        const message = error instanceof Error ? error.message : `Не удалось выполнить задачу`;
        await persistRunFailure(userId, taskId, epoch, message);
      } finally {
        if (live.get(taskId) === claimed) {
          live.delete(taskId);
        }
      }
    } catch {
      await Promise.resolve();
    }
  };

  const createTask = async (userId: string, input: CreateTaskInput): Promise<TaskNode> => {
    const goal = input.goal.trim();
    if (goal === ``) {
      return fail(`goal is required`);
    }
    const tasks = db.tasks(userId);
    if (input.projectId !== undefined) {
      assertLocalProject();
      const project = await tasks.findProject(input.projectId);
      if (project === undefined) {
        return fail(`project not found`);
      }
    }
    const plugin = await resolvePlugin(userId, {
      attachments: input.attachments,
      autonomy: input.autonomy,
      goal,
      pluginId: input.pluginId,
      projectId: input.projectId,
    });

    const node = await createTaskRecord(userId, { ...input, goal }, plugin);
    void runTask(userId, node.id);

    return node;
  };

  const sendMessage = async (userId: string, taskId: string, content: string, attachments: TaskAttachment[] = []) => {
    const tasks = db.tasks(userId);
    const message = content.trim() || (attachments.length > 0 ? `Посмотри приложенные файлы` : ``);
    if (message === ``) {
      return fail(`message is required`);
    }
    const task = await tasks.find(taskId);
    if (task === undefined) {
      return fail(`task not found`);
    }
    if (task.status === `waiting_human`) {
      return fail(`Сначала ответьте на вопрос`);
    }
    const epoch = epochOf(taskId);
    const prepared = await prepareNewAttachments(userId, task, message, attachments);
    await withLock(`state:${taskId}`, async () => {
      const latest = await tasks.find(taskId);
      if (latest === undefined || epochOf(taskId) !== epoch) {
        return fail(`Задача остановлена`);
      }
      if (latest.status === `waiting_human`) {
        return fail(`Сначала ответьте на вопрос`);
      }

      await tasks.addMessage(taskId, `user`, message, prepared);
      const slot = live.get(taskId);
      if (Status.canClarify(latest.status) && slot !== undefined) {
        const userMessage: LiveUserMessage = { attachments: prepared, content: message, role: `user` };
        if (slot.appendUserText === undefined) {
          slot.inbox.push(userMessage);
        } else {
          slot.appendUserText(userMessage);
        }
      } else {
        live.delete(taskId);
        await tasks.update(taskId, { finishedAt: null, goal: message, status: `queued` });
        void runTask(userId, taskId);
      }

      return emitEvent(userId, taskId, `task.updated`, { message });
    });

    return getTaskWithoutRecover(userId, taskId);
  };

  const setModel = async (userId: string, taskId: string, model: string, purpose: ModelPurpose = `chat`) => {
    const next = model.trim();
    const settings = await getModelSettings(userId);
    assertChoice(purpose, next, settings.enabledModels);
    const task = await db.tasks(userId).find(taskId);
    if (task === undefined) {
      return fail(`task not found`);
    }
    const frozen = await freezeModels(userId, task);
    const models = { ...modelsOf(frozen, settings.enabledModels), [purpose]: next };
    await updateTask(userId, taskId, { model: purpose === `chat` ? next : (models.chat ?? frozen.model), models });

    return getTaskWithoutRecover(userId, taskId);
  };

  const dropWaiters = (humans: readonly { id: string; status: string }[]) => {
    for (const human of humans) {
      if (human.status === `pending`) {
        waiters.get(human.id)?.resolve({ cancelled: true });
        waiters.delete(human.id);
      }
    }
  };

  const haltTree = async (userId: string, taskId: string, status: `cancelled` | `paused`) => {
    const tasks = db.tasks(userId);

    const task = await withLock(`state:${taskId}`, async () => {
      const row = await tasks.find(taskId);
      if (row === undefined) {
        return fail(`task not found`);
      }
      if (Status.terminal(row.status)) {
        return undefined;
      }
      bumpEpoch(taskId);
      live.get(taskId)?.stop();
      live.delete(taskId);
      const view = asView(row.view);
      await updateTask(userId, taskId, {
        ...(status === `cancelled` && { finishedAt: new Date() }),
        ...(view.kind === `progress` && {
          view: { ...view, title: status === `cancelled` ? `Остановлено пользователем` : `Пауза` },
        }),
        status,
      });

      return row;
    });
    if (task === undefined) {
      return;
    }
    dropWaiters(await tasks.listHumans(taskId));
    const children = await tasks.listChildren(taskId);
    for (const child of children) {
      dropWaiters(await tasks.listHumans(child.id));
    }
    await tasks.cancelHumans(taskId);
    if (task.rootTaskId !== taskId) {
      const hosted = (await tasks.listHumans(task.rootTaskId)).filter(
        human => human.status === `pending` && human.sourceTaskId === taskId,
      );
      dropWaiters(hosted);
      await tasks.cancelHumans(task.rootTaskId, taskId);
    }
    const open = children.filter(child => !Status.terminal(child.status));
    await Promise.all(open.map(async child => haltTree(userId, child.id, status)));
    if (task.parentTaskId !== null) {
      await releaseWaiting(userId, task.parentTaskId);
    }
  };

  const stopTask = async (userId: string, taskId: string) => {
    await haltTree(userId, taskId, `cancelled`);
  };

  const pauseTask = async (userId: string, taskId: string) => {
    await haltTree(userId, taskId, `paused`);
  };

  const resumePausedChildren = async (userId: string, taskId: string) => {
    const children = await db.tasks(userId).listChildren(taskId);
    for (const child of children) {
      if (child.status === `paused`) {
        await freezeModels(userId, child);
        await resumePausedChildren(userId, child.id);
        await updateTask(userId, child.id, { finishedAt: null, status: `queued` });
        void runTask(userId, child.id, { resume: true });
      }
    }
  };

  const resumeTask = async (userId: string, taskId: string) => {
    const task = await db.tasks(userId).find(taskId);
    if (task === undefined) {
      return fail(`task not found`);
    }
    await freezeModels(userId, task);
    if (task.status !== `paused` && task.status !== `failed`) {
      return getTaskWithoutRecover(userId, taskId);
    }
    if (await budgetBlocked(userId, taskId)) {
      await failBudget(userId, taskId);

      return getTaskWithoutRecover(userId, taskId);
    }
    await resumePausedChildren(userId, taskId);
    await updateTask(userId, taskId, { finishedAt: null, status: `queued` });
    void runTask(userId, taskId, { resume: true });

    return getTaskWithoutRecover(userId, taskId);
  };

  const assertLocalProject = () => {
    if (!allowLocalProject) {
      fail(`Локальные проекты доступны только в локальном режиме Snappy`);
    }
  };

  const createProject = async (
    userId: string,
    { localPath: path, name: title }: CreateProjectInput,
  ): Promise<ProjectDto> => {
    const name = title.trim();
    if (name === ``) {
      return fail(`name is required`);
    }
    assertLocalProject();
    const localPath = path.trim();
    if (localPath === `` || !isAbsolute(localPath)) {
      return fail(`Укажите абсолютный путь к локальной папке`);
    }
    if (
      !(await stat(localPath).then(
        info => info.isDirectory(),
        () => false,
      ))
    ) {
      return fail(`Папка проекта не найдена`);
    }
    const row = await db.tasks(userId).createProject({ localPath, name });

    return toProject(row);
  };

  const listProjects = async (userId: string) =>
    allowLocalProject ? (await db.tasks(userId).listProjects()).map(toProject) : [];

  const setAutonomy = async (userId: string, taskId: string, autonomy: TaskAutonomy) => {
    if (![`auto`, `collaborative`, `manual`].includes(autonomy)) {
      return fail(`invalid autonomy`);
    }
    await updateTask(userId, taskId, { autonomy });
    const children = await db.tasks(userId).listChildren(taskId);
    await Promise.all(children.map(async child => setAutonomy(userId, child.id, autonomy)));

    return getTaskWithoutRecover(userId, taskId);
  };

  return {
    answerHuman,
    createProject,
    createTask,
    getTask,
    listBoard,
    listPlugins,
    listProjects,
    pauseTask,
    resumeTask,
    sendMessage,
    setAutonomy,
    setModel,
    stopTask,
    subscribe,
  };
};

export type TaskService = ReturnType<typeof TaskService>;
