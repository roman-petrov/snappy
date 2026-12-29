export type WorkflowCommand = { description: string; label: string; name: string; steps: readonly WorkflowStep[] };

export type WorkflowRunResult = { exitCode: number; message: string };

export type WorkflowSnapshot = {
  description: string;
  done: number;
  elapsedMs: number;
  exitCode?: number;
  failed: number;
  label: string;
  message?: string;
  name: string;
  running: number;
  startedAt: number;
  status: WorkflowRunStatus;
  steps: readonly WorkflowStep[];
  total: number;
  waiting: number;
};

export type WorkflowStep = {
  id: string;
  kind: WorkflowStepKind;
  label: string;
  lock?: string;
  parentId?: string;
  seconds?: number;
  startedAt?: number;
  status: WorkflowStepStatus;
};

export type WorkflowStepKind = `composite` | `leaf`;

export type WorkflowStepStatus = `blocked` | `fail` | `ok` | `queued` | `running` | `slot`;

type WorkflowRunStatus = `fail` | `idle` | `ok` | `running`;

const IdleSnapshot = (): WorkflowSnapshot => ({
  description: ``,
  done: 0,
  elapsedMs: 0,
  failed: 0,
  label: ``,
  name: ``,
  running: 0,
  startedAt: 0,
  status: `idle`,
  steps: [],
  total: 0,
  waiting: 0,
});

export { IdleSnapshot };
