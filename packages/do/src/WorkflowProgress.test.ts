import { describe, expect, it, vi } from "vitest";

import type { WorkflowCommand } from "./Workflow";

import { WorkflowProgress } from "./WorkflowProgress";

const command: WorkflowCommand = {
  description: `Run checks.`,
  label: `Checks`,
  name: `verify`,
  steps: [
    { id: `check`, kind: `leaf`, label: `Check`, status: `queued` },
    { id: `lint`, kind: `leaf`, label: `Lint`, status: `queued` },
  ],
};

describe(`begin`, () => {
  it(`opens a running snapshot with queued leaf steps`, () => {
    const progress = WorkflowProgress();
    progress.begin(command);
    const snapshot = progress.snapshot();

    expect(snapshot.status).toBe(`running`);
    expect(snapshot.name).toBe(`verify`);
    expect(snapshot.total).toBe(2);
    expect(snapshot.steps.every(step => step.status === `queued`)).toBe(true);
  });
});

describe(`finish`, () => {
  it(`counts completed leaves and keeps the run open until complete`, () => {
    const progress = WorkflowProgress();
    progress.begin(command);
    progress.running(`check`);
    progress.finish(`check`, 0, 42);
    const snapshot = progress.snapshot();

    expect(snapshot.status).toBe(`running`);
    expect(snapshot.done).toBe(1);
    expect(snapshot.steps.find(step => step.id === `check`)).toMatchObject({ seconds: 42, status: `ok` });
  });
});

describe(`blocked`, () => {
  it(`counts waiting leaves`, () => {
    const progress = WorkflowProgress();
    progress.begin(command);
    progress.blocked(`lint`, `fmt`);
    const snapshot = progress.snapshot();

    expect(snapshot.waiting).toBe(1);
    expect(snapshot.steps.find(step => step.id === `lint`)).toMatchObject({ lock: `fmt`, status: `blocked` });
  });
});

describe(`complete`, () => {
  it(`marks the run failed and keeps the last message`, () => {
    const progress = WorkflowProgress();
    progress.begin(command);
    progress.running(`check`);
    progress.finish(`check`, 1, 42);
    progress.complete(1, `check failed.`);
    const snapshot = progress.snapshot();

    expect(snapshot.status).toBe(`fail`);
    expect(snapshot.exitCode).toBe(1);
    expect(snapshot.message).toBe(`check failed.`);
    expect(snapshot.failed).toBe(1);
  });
});

describe(`subscribe`, () => {
  it(`notifies listeners on progress changes until unsubscribed`, () => {
    const progress = WorkflowProgress();
    const listener = vi.fn();
    const unsubscribe = progress.subscribe(listener);

    progress.begin(command);
    progress.running(`check`);
    unsubscribe();
    progress.finish(`check`, 0, 1);

    expect(listener).toHaveBeenCalledTimes(2);
  });
});

describe(`snapshot`, () => {
  it(`returns idle before the first run`, () => {
    expect(WorkflowProgress().snapshot().status).toBe(`idle`);
  });
});
