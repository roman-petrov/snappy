import type { WorkflowStep } from "@snappy/do/workflow";

export type WorkflowCard = {
  children: readonly WorkflowCard[];
  done: number;
  id: string;
  kind: WorkflowStep[`kind`];
  label: string;
  mark: string;
  percent: number;
  spinning: boolean;
  tail: string;
  tone: WorkflowCardTone;
  total: number;
};

export type WorkflowCardTone = `fail` | `idle` | `ok` | `run` | `wait`;
