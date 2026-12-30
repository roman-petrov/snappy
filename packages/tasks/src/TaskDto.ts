/* eslint-disable unicorn/no-null */
/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import type { DbProject, DbTaskArtifact, DbTaskEvent, DbTaskHumanRequest, DbTaskMessage } from "@snappy/db";

import { AiModelChoice, type EnabledModels, type ModelPurpose } from "@snappy/ai";

import type {
  ProjectDto,
  TaskArtifact,
  TaskAutonomy,
  TaskEvent,
  TaskHumanRequest,
  TaskMessage,
  TaskModels,
  TaskStatus,
  TaskStep,
  TaskView,
} from "./Types";

import { TaskText } from "./TaskText";

const { iso } = TaskText;
const toArtifact = (row: DbTaskArtifact): TaskArtifact => ({ ...row, createdAt: iso(row.createdAt) });
const toMessage = (row: DbTaskMessage): TaskMessage => ({ ...row, createdAt: iso(row.createdAt) });

const toHuman = (row: DbTaskHumanRequest): TaskHumanRequest => ({
  ...row,
  answeredAt: row.answeredAt === null ? null : iso(row.answeredAt),
  createdAt: iso(row.createdAt),
});

const toEvent = (row: DbTaskEvent): TaskEvent => ({ ...row, createdAt: iso(row.createdAt) });

const toProject = (row: DbProject): ProjectDto => ({
  ...row,
  createdAt: iso(row.createdAt),
  updatedAt: iso(row.updatedAt),
});

const statusOf = (value: string): TaskStatus => value as TaskStatus;
const autonomyOf = (value: string): TaskAutonomy => value as TaskAutonomy;
const asSteps = (value: unknown): TaskStep[] => (Array.isArray(value) ? (value as TaskStep[]) : []);

const asView = (value: unknown): TaskView =>
  value instanceof Object && `kind` in value ? (value as TaskView) : { kind: `progress`, title: `Задача принята` };

const allowedId = (purpose: ModelPurpose, enabled: EnabledModels, id: string) =>
  AiModelChoice.allowed(purpose, enabled).some(item => item.name === id);

const asModels = (value: unknown): TaskModels | undefined => {
  if (value === null || value === undefined || typeof value !== `object` || Array.isArray(value)) {
    return undefined;
  }

  return Object.fromEntries(
    AiModelChoice.purposes.flatMap(purpose => {
      const id = (value as Record<string, unknown>)[purpose];

      return typeof id === `string` && id !== `` ? [[purpose, id]] : [];
    }),
  );
};

const fillMissing = (
  requested: TaskModels,
  enabled: EnabledModels,
  preference?: (purpose: ModelPurpose) => string | undefined,
): TaskModels =>
  Object.fromEntries(
    AiModelChoice.purposes.flatMap(purpose => {
      const explicit = requested[purpose];
      if (explicit !== undefined) {
        return [[purpose, explicit]];
      }

      return AiModelChoice.entry({ enabled, preference: preference?.(purpose), purpose });
    }),
  );

const modelsOf = (row: { model: null | string; models: unknown }, enabled: EnabledModels): TaskModels => {
  const stored = asModels(row.models);
  if (stored !== undefined) {
    return fillMissing(stored, enabled);
  }

  const chat = row.model !== null && row.model !== `` && allowedId(`chat`, enabled, row.model) ? row.model : undefined;

  return fillMissing(chat === undefined ? {} : { chat }, enabled);
};

export const TaskDto = {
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
};
