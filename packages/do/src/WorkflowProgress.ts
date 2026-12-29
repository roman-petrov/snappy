/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
import { _ } from "@snappy/core";

import { IdleSnapshot, type WorkflowCommand, type WorkflowSnapshot, type WorkflowStep } from "./Workflow";

type MutableRun = {
  description: string;
  exitCode?: number;
  label: string;
  message?: string;
  name: string;
  startedAt: number;
  status: WorkflowSnapshot[`status`];
  steps: WorkflowStep[];
};

export const WorkflowProgress = () => {
  let current: MutableRun | undefined;
  let finishedAt: number | undefined;
  const listeners = new Set<() => void>();

  const notify = () => {
    for (const listener of listeners) {
      listener();
    }
  };

  const begin = (command: WorkflowCommand) => {
    finishedAt = undefined;
    current = {
      description: command.description,
      label: command.label,
      name: command.name,
      startedAt: _.now(),
      status: `running`,
      steps: command.steps.map(step => ({ ...step, status: `queued` })),
    };
    notify();
  };

  const patch = (
    id: string,
    next: Partial<Pick<WorkflowStep, `lock` | `seconds` | `startedAt`>> & Pick<WorkflowStep, `status`>,
  ) => {
    if (current === undefined) {
      return;
    }

    current.steps = current.steps.map(step =>
      step.id === id
        ? {
            id: step.id,
            kind: step.kind,
            label: step.label,
            ...(step.parentId === undefined ? undefined : { parentId: step.parentId }),
            status: next.status,
            ...(next.lock === undefined ? undefined : { lock: next.lock }),
            ...(next.seconds === undefined ? undefined : { seconds: next.seconds }),
            ...(next.startedAt === undefined ? undefined : { startedAt: next.startedAt }),
          }
        : step,
    );
    notify();
  };

  const blocked = (id: string, lock: string) => {
    patch(id, { lock, status: `blocked` });
  };

  const slot = (id: string) => {
    patch(id, { status: `slot` });
  };

  const running = (id: string) => {
    patch(id, { startedAt: _.now(), status: `running` });
  };

  const finish = (id: string, exitCode: number, seconds: number) => {
    patch(id, { seconds, status: exitCode === 0 ? `ok` : `fail` });
  };

  const complete = (exitCode: number, message: string) => {
    if (current === undefined) {
      return;
    }

    current.exitCode = exitCode;
    current.message = message;
    current.status = exitCode === 0 ? `ok` : `fail`;
    finishedAt = _.now();
    notify();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  };

  const snapshot = (): WorkflowSnapshot => {
    if (current === undefined) {
      return IdleSnapshot();
    }

    const leaves = current.steps.filter(step => step.kind === `leaf`);
    const failed = leaves.filter(step => step.status === `fail`).length;
    const ok = leaves.filter(step => step.status === `ok`).length;
    const runningCount = leaves.filter(step => step.status === `running`).length;
    const waiting = leaves.filter(step => step.status === `blocked` || step.status === `slot`).length;

    return {
      description: current.description,
      done: ok + failed,
      elapsedMs: Math.max(0, (finishedAt ?? _.now()) - current.startedAt),
      exitCode: current.exitCode,
      failed,
      label: current.label,
      message: current.message,
      name: current.name,
      running: runningCount,
      startedAt: current.startedAt,
      status: current.status,
      steps: current.steps.map(step => ({ ...step })),
      total: leaves.length,
      waiting,
    };
  };

  return { begin, blocked, complete, finish, running, slot, snapshot, subscribe };
};

export type WorkflowProgress = ReturnType<typeof WorkflowProgress>;
