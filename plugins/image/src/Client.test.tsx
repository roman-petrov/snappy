import type { TaskNode } from "@snappy/sdk/contract";

/* @vitest-environment jsdom */
import { cleanup, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import plugin from "./Client";

const absent = ((): null => {
  const value: unknown = JSON.parse(`null`);
  if (value !== null) {
    throw new Error(`expected null`);
  }

  return value;
})();

const node = (input: Partial<TaskNode> = {}): TaskNode => ({
  artifacts: [],
  autonomy: `auto`,
  budgetRub: absent,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: absent,
  finishedAt: absent,
  goal: `Открытка`,
  humans: [],
  id: `task-1`,
  messages: [],
  model: absent,
  models: {},
  parentRunId: absent,
  parentTaskId: absent,
  pluginId: `image`,
  projectId: absent,
  rootTaskId: `task-1`,
  spentRub: 0,
  status: `done`,
  steps: [],
  title: `Открытка`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user-1`,
  view: { kind: `image`, title: `Изображение`, url: `https://example.test/card.png` },
  ...input,
});

describe(`boardView`, () => {
  it(`renders a supported image preview`, () => {
    const Board = plugin.boardView;
    if (Board === undefined) {
      throw new Error(`missing boardView`);
    }
    const { container } = render(<Board task={node()} />);

    expect(container.querySelector(`img`)?.getAttribute(`src`)).toBe(`https://example.test/card.png`);
    cleanup();
  });

  it(`falls back without a broken preview when the image url is unsafe`, () => {
    const Board = plugin.boardView;
    if (Board === undefined) {
      throw new Error(`missing boardView`);
    }
    const { container } = render(
      <Board
        task={node({ view: { kind: `image`, title: `Изображение`, url: [`javascript`, `alert(1)`].join(`:`) } })}
      />,
    );

    expect(container.querySelector(`img`)).toBeNull();
    expect(container.textContent).toContain(`Изображение`);
    cleanup();
  });
});
