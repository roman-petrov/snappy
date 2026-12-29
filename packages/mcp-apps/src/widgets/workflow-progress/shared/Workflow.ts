import type { WorkflowCommand, WorkflowRunResult, WorkflowSnapshot } from "@snappy/do/workflow";

export const WorkflowProgressResourceUri = `ui://do/workflow-progress.html`;

export const WorkflowUserId = `widget`;

export type WorkflowHostApi = {
  commands: readonly WorkflowCommandOption[];
  run: (script: string) => Promise<WorkflowRunOutcome>;
  snapshot: () => WorkflowSnapshot;
  subscribe: (listener: () => void) => () => void;
  wait: () => Promise<WorkflowSnapshot>;
};

export type WorkflowRunner = {
  commands: readonly WorkflowCommandOption[];
  resolve: (script: string) => { command: WorkflowCommand; ok: true } | { error: string; ok: false };
  run: (name: string) => Promise<WorkflowRunResult>;
};

type WorkflowCommandOption = { description: string; name: string };

type WorkflowRunOutcome = { snapshot: WorkflowSnapshot; started: boolean };
