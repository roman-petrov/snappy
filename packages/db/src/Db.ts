import {
  DbCore,
  DbCoreAdmin,
  type DbCoreAuth,
  type DbCoreBalance,
  type DbCoreBalanceHistoryMeta,
  type DbCoreFeedArtifact,
  type DbCoreFeedEvent,
  type DbCorePaymentLogEntry,
  type DbCoreSettings,
  type DbCoreStudio,
  type DbCoreUser,
} from "@snappy/db-core";

export const Db = DbCore;

export type Db = ReturnType<typeof Db>;

export const AdminDb = DbCoreAdmin;

export type AdminDb = ReturnType<typeof AdminDb>;

export type DbAuth = DbCoreAuth;

export type DbBalance = DbCoreBalance;

export type DbBalanceHistoryMeta = DbCoreBalanceHistoryMeta;

export type DbFeedArtifact = DbCoreFeedArtifact;

export type DbFeedEvent = DbCoreFeedEvent;

export type DbPaymentLogEntry = DbCorePaymentLogEntry;

export type {
  DbStudioChat,
  DbStudioChatInput,
  DbStudioChatSummary,
  DbStudioContext,
  DbStudioContextInput,
  DbStudioPreference,
  DbStudioPreferenceInput,
  DbStudioProfile,
} from "@snappy/db-core";

export type DbSettings = DbCoreSettings;

export type DbStudio = DbCoreStudio;

export type DbUser = DbCoreUser;
