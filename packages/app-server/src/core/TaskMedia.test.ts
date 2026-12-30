/* eslint-disable unicorn/no-null */
import type { TaskArtifact, TaskNode } from "@snappy/tasks";

import { describe, expect, it } from "vitest";

import { TaskMedia } from "./TaskMedia";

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
  pluginId: `coding`,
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

const { compact, format, optional } = TaskMedia;

describe(`compact`, () => {
  it(`compacts nested image results and leaves original plugin data intact`, () => {
    const url = `data:image/png;base64,/9j/AAAA`;
    const child = node({ artifacts: [artifact({ id: `first`, kind: `image`, url })], view: { kind: `image`, url } });
    const result = compact(node({ children: [child], id: `parent` }));
    expect(result.children.at(0)?.view.url).toBe(`/api/task-image/task-1/first.jpeg`);
    expect(result.children.at(0)?.artifacts[0]?.url).toBe(result.children.at(0)?.view.url);
    expect(JSON.stringify(result)).not.toContain(`base64`);
    expect(child.view.url).toBe(url);
    expect(format(`data:image/svg+xml;base64,AAAA`)).toBeUndefined();
    expect(optional(undefined)).toBeUndefined();
  });
});
