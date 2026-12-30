import { describe, expect, it } from "vitest";

import { TaskStatus } from "./TaskStatus";

const { canAnswer, canClarify, canFinish, halted, recoverable, terminal } = TaskStatus;

describe(`terminal`, () => {
  it(`marks done, failed and cancelled as terminal`, () => {
    expect(terminal(`done`)).toBe(true);
    expect(terminal(`failed`)).toBe(true);
    expect(terminal(`cancelled`)).toBe(true);
    expect(terminal(`paused`)).toBe(false);
    expect(terminal(`running`)).toBe(false);
  });
});

describe(`halted`, () => {
  it(`treats pause as a halt together with terminal statuses`, () => {
    expect(halted(`paused`)).toBe(true);
    expect(halted(`cancelled`)).toBe(true);
    expect(halted(`waiting_human`)).toBe(false);
    expect(halted(`running`)).toBe(false);
  });
});

describe(`recoverable`, () => {
  it(`recovers live work and leaves paused tasks untouched`, () => {
    expect(recoverable(`running`)).toBe(true);
    expect(recoverable(`waiting_human`)).toBe(true);
    expect(recoverable(`paused`)).toBe(false);
    expect(recoverable(`done`)).toBe(false);
  });
});

describe(`canFinish`, () => {
  it(`allows finish only from queued or running`, () => {
    expect(canFinish(`running`)).toBe(true);
    expect(canFinish(`queued`)).toBe(true);
    expect(canFinish(`waiting_human`)).toBe(false);
    expect(canFinish(`paused`)).toBe(false);
  });
});

describe(`canClarify`, () => {
  it(`accepts clarifications while the task is queued or running`, () => {
    expect(canClarify(`running`)).toBe(true);
    expect(canClarify(`waiting_human`)).toBe(false);
  });
});

describe(`canAnswer`, () => {
  it(`accepts an answer only while waiting for a human`, () => {
    expect(canAnswer(`waiting_human`)).toBe(true);
    expect(canAnswer(`paused`)).toBe(false);
    expect(canAnswer(`running`)).toBe(false);
  });
});
