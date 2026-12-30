/* @vitest-environment node */
/* eslint-disable unicorn/no-null */
import type { TaskArtifact, TaskNode } from "@snappy/tasks";

import { heroImageOf } from "@snappy/sdk";
import { describe, expect, it } from "vitest";

const taskImageUrl = (task: TaskNode) => heroImageOf(task)?.url;

const artifact = (input: Partial<TaskArtifact> & Pick<TaskArtifact, `id` | `kind`>): TaskArtifact => ({
  createdAt: `2026-01-01T00:00:00.000Z`,
  metadata: {},
  mime: ``,
  taskId: `task-1`,
  text: ``,
  title: ``,
  url: ``,
  ...input,
});

const node = (input: Partial<TaskNode> = {}): TaskNode => ({
  artifacts: [],
  autonomy: `auto`,
  budgetRub: null,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: null,
  finishedAt: null,
  goal: `Сделать`,
  humans: [],
  id: `task-1`,
  messages: [],
  model: null,
  models: {},
  parentRunId: null,
  parentTaskId: null,
  pluginId: `image`,
  projectId: null,
  rootTaskId: `task-1`,
  spentRub: 0,
  status: `done`,
  steps: [],
  title: `Задача`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user-1`,
  view: { kind: `text`, text: `Готово.` },
  ...input,
});

describe(`taskImageUrl`, () => {
  it(`keeps supported http and generated png data urls`, () => {
    expect(taskImageUrl(node({ view: { kind: `image`, url: `https://example.test/card.png` } }))).toBe(
      `https://example.test/card.png`,
    );
    expect(taskImageUrl(node({ view: { kind: `image`, url: `data:image/png;base64,aaaa` } }))).toBe(
      `data:image/png;base64,aaaa`,
    );
  });

  it(`uses a safe image artifact when the view has no image url`, () => {
    expect(
      taskImageUrl(
        node({
          artifacts: [
            artifact({ id: `img-1`, kind: `image`, mime: `image/png`, url: `https://example.test/card.png` }),
          ],
        }),
      ),
    ).toBe(`https://example.test/card.png`);
  });

  it(`drops unsafe urls so history stays a note instead of a broken poster`, () => {
    expect(taskImageUrl(node({ view: { kind: `image`, url: [`javascript`, `alert(1)`].join(`:`) } }))).toBeUndefined();
    expect(taskImageUrl(node({ view: { kind: `image`, url: `data:image/svg+xml;base64,aaaa` } }))).toBeUndefined();
    expect(
      taskImageUrl(
        node({ artifacts: [artifact({ id: `img-1`, kind: `image`, mime: `image/png`, url: `/local/card.png` })] }),
      ),
    ).toBeUndefined();
  });
});
