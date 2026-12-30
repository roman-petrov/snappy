/* @vitest-environment node */
/* eslint-disable unicorn/no-null */
import type { TaskArtifact, TaskNode } from "@snappy/tasks";

import { safeMediaUrl } from "@snappy/sdk";
import { describe, expect, it } from "vitest";

import { TaskChatData } from "./TaskChat.helpers";

const { artifactsForMessage, chatAttachments, unboundChatArtifacts } = TaskChatData;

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
  view: { kind: `report`, text: `Готово.` },
  ...input,
});

describe(`safeMediaUrl`, () => {
  it(`rejects script and html urls`, () => {
    expect(safeMediaUrl([`javascript`, `alert(1)`].join(`:`))).toBeUndefined();
    expect(safeMediaUrl(`data:text/html,<b>x</b>`)).toBeUndefined();
    expect(safeMediaUrl(`https://example.test/a.png`)).toBe(`https://example.test/a.png`);
  });
});

describe(`chatAttachments`, () => {
  it(`keeps the file label when a legacy attachment has an invalid preview`, () => {
    expect(chatAttachments([{ dataUrl: 42, mime: `image/png`, name: `photo.png` }])).toMatchObject([
      { dataUrl: undefined, mime: `image/png`, name: `photo.png` },
    ]);
  });
});

describe(`artifactsForMessage`, () => {
  it(`returns only artifacts bound to that message`, () => {
    const bound = artifact({ id: `img-1`, kind: `image`, metadata: { messageId: `m-1` }, title: `Кадр` });

    const items = artifactsForMessage(
      node({
        artifacts: [bound, artifact({ id: `img-2`, kind: `image`, title: `Другой` })],
        messages: [
          {
            attachments: [],
            content: `Готово`,
            createdAt: `2026-01-01T00:00:00.000Z`,
            id: `m-1`,
            role: `assistant`,
            taskId: `task-1`,
          },
        ],
      }),
      `m-1`,
    );

    expect(items.map(item => item.id)).toStrictEqual([`img-1`]);
  });
});

describe(`unboundChatArtifacts`, () => {
  it(`keeps unbound files in a compact section and hides review plus message attachments`, () => {
    const items = unboundChatArtifacts(
      node({
        artifacts: [
          artifact({ id: `r-1`, kind: `review`, text: `Длинное ревью`, title: `Ревью` }),
          artifact({ id: `img-1`, kind: `image`, metadata: { messageId: `m-1` }, title: `Кадр` }),
          artifact({ id: `f-1`, kind: `file`, title: `notes.txt` }),
          artifact({ id: `f-2`, kind: `file`, title: `photo.png` }),
          artifact({ id: `f-2`, kind: `file`, title: `photo.png` }),
        ],
        messages: [
          {
            attachments: [{ mime: `image/png`, name: `photo.png`, size: 12 }],
            content: `Смотри`,
            createdAt: `2026-01-01T00:00:00.000Z`,
            id: `m-1`,
            role: `user`,
            taskId: `task-1`,
          },
        ],
      }),
    );

    expect(items.map(item => item.id)).toStrictEqual([`f-1`]);
  });
});
