/* eslint-disable perfectionist/sort-objects */
import { sql } from "drizzle-orm";
import { boolean, foreignKey, index, jsonb, numeric, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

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
