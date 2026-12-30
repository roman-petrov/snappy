import { describe, expect, it } from "vitest";

import { TaskTree } from "./TaskTree";

const { displayStatus, pendingInTree } = TaskTree;

describe(`displayStatus`, () => {
  it(`shows waiting_human when a descendant waits for an answer`, () => {
    expect(displayStatus({ children: [{ children: [], status: `waiting_human` }], status: `running` })).toBe(
      `waiting_human`,
    );
  });

  it(`keeps paused and terminal statuses`, () => {
    expect(displayStatus({ children: [{ children: [], status: `waiting_human` }], status: `paused` })).toBe(`paused`);
    expect(displayStatus({ children: [], status: `done` })).toBe(`done`);
  });
});

describe(`pendingInTree`, () => {
  it(`collects pending humans from the node and descendants`, () => {
    const pending = pendingInTree({
      children: [{ children: [], humans: [{ id: `c`, status: `pending` }] }],
      humans: [
        { id: `p`, status: `pending` },
        { id: `a`, status: `answered` },
      ],
    });

    expect(pending.map(human => human.id)).toStrictEqual([`p`, `c`]);
  });
});
