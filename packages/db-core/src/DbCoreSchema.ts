/* eslint-disable perfectionist/sort-objects */
import { sql } from "drizzle-orm";
import {
  boolean,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const decimal = (name: string) => numeric(name, { mode: `number`, precision: 12, scale: 2 });
const createdAt = () => timestamp(`createdAt`, { precision: 3 }).notNull().defaultNow();

const updatedAt = () =>
  timestamp(`updatedAt`, { precision: 3 })
    .notNull()
    .$defaultFn(() => new Date())
    .$onUpdateFn(() => new Date());

export const user = pgTable(
  `user`,
  {
    id: text(`id`).primaryKey(),
    name: text(`name`).notNull(),
    email: text(`email`).notNull(),
    emailVerified: boolean(`emailVerified`).notNull().default(false),
    image: text(`image`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [uniqueIndex(`user_email_key`).on(table.email)],
);

export const session = pgTable(
  `session`,
  {
    id: text(`id`).primaryKey(),
    expiresAt: timestamp(`expiresAt`, { precision: 3 }).notNull(),
    token: text(`token`).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    ipAddress: text(`ipAddress`),
    userAgent: text(`userAgent`),
    userId: text(`userId`).notNull(),
  },
  table => [
    uniqueIndex(`session_token_key`).on(table.token),
    index(`session_userId_idx`).on(table.userId),
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `session_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const account = pgTable(
  `account`,
  {
    id: text(`id`).primaryKey(),
    issuer: text(`issuer`).notNull().default(`local:credential`),
    accountId: text(`accountId`).notNull(),
    providerId: text(`providerId`).notNull(),
    userId: text(`userId`).notNull(),
    accessToken: text(`accessToken`),
    refreshToken: text(`refreshToken`),
    idToken: text(`idToken`),
    accessTokenExpiresAt: timestamp(`accessTokenExpiresAt`, { precision: 3 }),
    refreshTokenExpiresAt: timestamp(`refreshTokenExpiresAt`, { precision: 3 }),
    scope: text(`scope`),
    password: text(`password`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [
    uniqueIndex(`account_issuer_accountId_key`).on(table.issuer, table.accountId),
    index(`account_userId_idx`).on(table.userId),
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `account_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const verification = pgTable(
  `verification`,
  {
    id: text(`id`).primaryKey(),
    identifier: text(`identifier`).notNull(),
    value: text(`value`).notNull(),
    expiresAt: timestamp(`expiresAt`, { precision: 3 }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [index(`verification_identifier_idx`).on(table.identifier)],
);

export const userBalance = pgTable(
  `user_balance`,
  {
    userId: text(`userId`).primaryKey(),
    amount: decimal(`amount`)
      .notNull()
      .default(sql`'0'`),
  },
  table => [
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `user_balance_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const balanceHistory = pgTable(
  `balance_history`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    createdAt: createdAt(),
    userId: text(`userId`).notNull(),
    kind: text(`kind`).notNull(),
    amountRub: decimal(`amountRub`).notNull(),
    balanceAfter: decimal(`balanceAfter`).notNull(),
    meta: jsonb(`meta`),
  },
  table => [
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `balance_history_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const paymentLog = pgTable(
  `payment_logs`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    createdAt: createdAt(),
    type: text(`type`).notNull(),
    userId: text(`userId`),
    paymentId: text(`paymentId`),
    amount: decimal(`amount`),
    currency: text(`currency`),
    status: text(`status`).notNull(),
    idempotenceKey: text(`idempotenceKey`),
    errorMessage: text(`errorMessage`),
  },
  table => [uniqueIndex(`payment_logs_paymentId_status_key`).on(table.paymentId, table.status)],
);

export const userSettings = pgTable(
  `user_settings`,
  {
    userId: text(`userId`).primaryKey(),
    llmChatModel: text(`llmChatModel`),
    llmImageModel: text(`llmImageModel`),
    llmImageQuality: text(`llmImageQuality`),
    llmSpeechRecognitionModel: text(`llmSpeechRecognitionModel`),
    aiTunnelKey: text(`aiTunnelKey`).notNull().default(``),
    aiTunnelDirect: boolean(`aiTunnelDirect`).notNull().default(false),
    llmVisionModel: text(`llmVisionModel`),
    llmWebSearchModel: text(`llmWebSearchModel`),
    llmReasoningEffort: text(`llmReasoningEffort`),
    enabledPlugins: jsonb(`enabledPlugins`).$type<string[]>().notNull().default([]),
    enabledModels: jsonb(`enabledModels`).$type<Partial<Record<string, string[]>>>(),
  },
  table => [
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `user_settings_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const feedArtifact = pgTable(
  `feed_artifact`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text(`userId`).notNull(),
    type: text(`type`).notNull(),
    generationPrompt: text(`generationPrompt`).notNull(),
    text: text(`text`).notNull().default(``),
    src: text(`src`).notNull().default(``),
    createdAt: createdAt(),
  },
  table => [
    index(`feed_artifact_userId_createdAt_id_idx`).on(
      table.userId,
      table.createdAt.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
    index(`feed_artifact_userId_src_idx`).on(table.userId, table.src),
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `feed_artifact_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const project = pgTable(
  `project`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text(`userId`).notNull(),
    name: text(`name`).notNull(),
    localPath: text(`localPath`).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  table => [
    index(`project_userId_updatedAt_idx`).on(table.userId, table.updatedAt.desc()),
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `project_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const task = pgTable(
  `task`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text(`userId`).notNull(),
    parentTaskId: text(`parentTaskId`),
    parentRunId: text(`parentRunId`),
    rootTaskId: text(`rootTaskId`).notNull(),
    title: text(`title`).notNull(),
    goal: text(`goal`).notNull(),
    flowId: text(`flowId`).notNull().default(`general`),
    locale: text(`locale`).$type<`en` | `ru`>(),
    directAi: boolean(`directAi`).notNull().default(false),
    model: text(`model`),
    models: jsonb(`models`).$type<Partial<Record<string, string>>>(),
    status: text(`status`).notNull().default(`queued`),
    autonomy: text(`autonomy`).notNull().default(`auto`),
    currentStepId: text(`currentStepId`),
    steps: jsonb(`steps`).$type<unknown[]>().notNull().default([]),
    view: jsonb(`view`).$type<Record<string, unknown>>().notNull().default({}),
    budgetRub: decimal(`budgetRub`),
    spentRub: decimal(`spentRub`)
      .notNull()
      .default(sql`'0'`),
    projectId: text(`projectId`),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
    finishedAt: timestamp(`finishedAt`, { precision: 3 }),
  },
  table => [
    index(`task_userId_parentTaskId_createdAt_id_idx`).on(
      table.userId,
      table.parentTaskId,
      table.createdAt.desc(),
      table.id.desc(),
    ),
    index(`task_rootTaskId_idx`).on(table.rootTaskId),
    foreignKey({ columns: [table.userId], foreignColumns: [user.id], name: `task_userId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
    foreignKey({ columns: [table.projectId], foreignColumns: [project.id], name: `task_projectId_fkey` })
      .onDelete(`set null`)
      .onUpdate(`cascade`),
  ],
);

export const taskEvent = pgTable(
  `task_event`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    taskId: text(`taskId`).notNull(),
    seq: integer(`seq`).notNull(),
    type: text(`type`).notNull(),
    payload: jsonb(`payload`).$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  table => [
    uniqueIndex(`task_event_taskId_seq_key`).on(table.taskId, table.seq),
    foreignKey({ columns: [table.taskId], foreignColumns: [task.id], name: `task_event_taskId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const taskMessage = pgTable(
  `task_message`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    taskId: text(`taskId`).notNull(),
    role: text(`role`).notNull(),
    content: text(`content`).notNull(),
    attachments: jsonb(`attachments`).$type<unknown[]>().notNull().default([]),
    createdAt: createdAt(),
  },
  table => [
    index(`task_message_taskId_createdAt_idx`).on(table.taskId, table.createdAt),
    foreignKey({ columns: [table.taskId], foreignColumns: [task.id], name: `task_message_taskId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const taskHumanRequest = pgTable(
  `task_human_request`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    taskId: text(`taskId`).notNull(),
    sourceTaskId: text(`sourceTaskId`),
    sourceRunId: text(`sourceRunId`),
    kind: text(`kind`).notNull().default(`question`),
    question: text(`question`).notNull(),
    options: jsonb(`options`).$type<unknown[]>().notNull().default([]),
    answer: jsonb(`answer`).$type<Record<string, unknown>>(),
    status: text(`status`).notNull().default(`pending`),
    createdAt: createdAt(),
    answeredAt: timestamp(`answeredAt`, { precision: 3 }),
  },
  table => [
    index(`task_human_request_taskId_status_idx`).on(table.taskId, table.status),
    foreignKey({ columns: [table.taskId], foreignColumns: [task.id], name: `task_human_request_taskId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);

export const taskArtifact = pgTable(
  `task_artifact`,
  {
    id: text(`id`)
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    taskId: text(`taskId`).notNull(),
    kind: text(`kind`).notNull(),
    title: text(`title`).notNull().default(``),
    url: text(`url`).notNull().default(``),
    text: text(`text`).notNull().default(``),
    mime: text(`mime`).notNull().default(``),
    metadata: jsonb(`metadata`).$type<Record<string, unknown>>().notNull().default({}),
    createdAt: createdAt(),
  },
  table => [
    index(`task_artifact_taskId_createdAt_idx`).on(table.taskId, table.createdAt),
    foreignKey({ columns: [table.taskId], foreignColumns: [task.id], name: `task_artifact_taskId_fkey` })
      .onDelete(`cascade`)
      .onUpdate(`cascade`),
  ],
);
