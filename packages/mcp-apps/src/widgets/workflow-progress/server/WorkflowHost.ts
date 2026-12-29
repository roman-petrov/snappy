/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
import type { WorkflowProgress } from "@snappy/do";

import type { WorkflowHostApi, WorkflowRunner } from "../shared";

type WorkflowHostConfig = { progress: WorkflowProgress; runner: WorkflowRunner };

export const WorkflowHost = ({ progress, runner }: WorkflowHostConfig): WorkflowHostApi => {
  let active: Promise<void> | undefined;
  const snapshot = () => progress.snapshot();

  const run = async (script: string) => {
    if (active !== undefined) {
      return { snapshot: snapshot(), started: false };
    }

    const resolved = runner.resolve(script);
    if (!resolved.ok) {
      return { snapshot: snapshot(), started: false };
    }

    active = runner
      .run(resolved.command.name)
      .then(() => undefined)
      .catch((error: unknown) => {
        progress.complete(1, error instanceof Error ? error.message : String(error));
      })
      .finally(() => {
        active = undefined;
      });

    await Promise.resolve();

    return { snapshot: snapshot(), started: true };
  };

  const wait = async () => {
    if (active !== undefined) {
      await active;
    }

    return snapshot();
  };

  const { commands } = runner;

  return { commands, run, snapshot, subscribe: progress.subscribe, wait };
};
