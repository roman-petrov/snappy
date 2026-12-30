import {
  DbCore,
  DbCoreAdmin,
  type DbCoreAuth,
  type DbCoreBalance,
  type DbCoreBalanceHistoryMeta,
  type DbCoreFeedArtifact,
  type DbCoreFeedEvent,
  type DbCoreHumanRequest,
  type DbCorePaymentLogEntry,
  type DbCoreProject,
  type DbCoreSettings,
  type DbCoreTask,
  type DbCoreTaskArtifact,
  type DbCoreTaskEvent,
  type DbCoreTaskMessage,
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

export type DbProject = DbCoreProject;

export type DbSettings = DbCoreSettings;

export type DbTask = DbCoreTask;

export type DbTaskArtifact = DbCoreTaskArtifact;

export type DbTaskEvent = DbCoreTaskEvent;

export type DbTaskHumanRequest = DbCoreHumanRequest;

export type DbTaskMessage = DbCoreTaskMessage;

export type DbUser = DbCoreUser;
