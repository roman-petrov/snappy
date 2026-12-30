import type { project, task, taskArtifact, taskEvent, taskHumanRequest, taskMessage } from "./DbCoreSchema";

export type DbCoreHumanRequest = typeof taskHumanRequest.$inferSelect;

export type DbCoreProject = typeof project.$inferSelect;

export type DbCoreTask = typeof task.$inferSelect;

export type DbCoreTaskArtifact = typeof taskArtifact.$inferSelect;

export type DbCoreTaskEvent = typeof taskEvent.$inferSelect;

export type DbCoreTaskMessage = typeof taskMessage.$inferSelect;
