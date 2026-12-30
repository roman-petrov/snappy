/* @vitest-environment node */
import type { TaskNode, TaskPluginContext } from "@snappy/sdk/contract";

import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import plugin from "./Server";

const absent = ((): null => {
  const value: unknown = JSON.parse(`null`);
  if (value !== null) {
    throw new Error(`expected null`);
  }

  return value;
})();

const task: TaskNode = {
  artifacts: [],
  autonomy: `auto`,
  budgetRub: absent,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: absent,
  finishedAt: absent,
  goal: `Собери форму`,
  humans: [],
  id: `task-1`,
  messages: [],
  model: absent,
  models: {},
  parentRunId: absent,
  parentTaskId: absent,
  pluginId: `coding`,
  projectId: `project-1`,
  rootTaskId: `task-1`,
  spentRub: 0,
  status: `running`,
  steps: [],
  title: `Задача`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user-1`,
  view: { kind: `progress`, title: `Работа` },
};

const contextFor = (root: string, extras: Partial<TaskPluginContext> = {}): TaskPluginContext => ({
  addArtifact: async () => {
    await Promise.resolve();

    return {
      createdAt: `2026-01-01T00:00:00.000Z`,
      id: `a-1`,
      kind: `review`,
      metadata: {},
      mime: ``,
      taskId: `task-1`,
      text: ``,
      title: ``,
      url: ``,
    };
  },
  addMessage: async () => {
    await Promise.resolve();

    return {
      attachments: [],
      content: ``,
      createdAt: `2026-01-01T00:00:00.000Z`,
      id: `m-1`,
      role: `assistant`,
      taskId: `task-1`,
    };
  },
  askHuman: async () => {
    await Promise.resolve();

    return ``;
  },
  chatModel: async () => {
    await Promise.resolve();

    return {
      assistantReasoningExtras: () => ({}),
      assistantToolCallsExtras: () => ({}),
      capabilities: { input: [`text`], output: [`text`] },
      completions: () => ({
        assistant: async () => {
          await Promise.resolve();

          return { content: `Вердикт: принято\nКрай закрыт.`, role: `assistant` as const };
        },
        chatText: async function* chatText() {
          await Promise.resolve();
          yield ``;
        },
        cost: async () => {
          await Promise.resolve();

          return 42;
        },
        messages: async () => {
          await Promise.resolve();

          return [];
        },
        reasoningText: async function* reasoningText() {
          await Promise.resolve();
          yield ``;
        },
        stream: async function* stream() {
          await Promise.resolve();
          yield {
            stream: (async function* empty() {
              await Promise.resolve();
              yield ``;
            })(),
            type: `chat` as const,
          };
        },
      }),
      cost: `low`,
      matches: () => true,
      name: `chat`,
      reasoningOff: `omit`,
      source: `ai-tunnel`,
      streamDelta: () => undefined,
      type: `chat`,
    };
  },
  delegate: async () => {
    await Promise.resolve();

    return undefined;
  },
  generateImage: async () => {
    await Promise.resolve();

    return {
      artifact: {
        createdAt: `2026-01-01T00:00:00.000Z`,
        id: `a-1`,
        kind: `image`,
        metadata: {},
        mime: `image/png`,
        taskId: `task-1`,
        text: ``,
        title: ``,
        url: ``,
      },
      url: ``,
    };
  },
  getTask: async () => {
    await Promise.resolve();

    return task;
  },
  locale: `ru`,
  project: { id: `project-1`, name: `Demo`, root },
  recordCost: async () => {
    await Promise.resolve();
  },
  runAgent: async () => {
    await Promise.resolve();

    return { answer: `Форма собрана.`, messages: [], stopped: false };
  },
  setStatus: async () => {
    await Promise.resolve();
  },
  setStep: async () => {
    await Promise.resolve();
  },
  setSteps: async () => {
    await Promise.resolve();
  },
  setView: async () => {
    await Promise.resolve();
  },
  taskId: `task-1`,
  userId: `user-1`,
  webSearch: async () => {
    await Promise.resolve();

    return ``;
  },
  ...extras,
});

describe(`run`, () => {
  it(`lists every changed file in the report even when review reads a subset`, async () => {
    const root = await mkdtemp(join(tmpdir(), `snappy-coding-`));
    const views: unknown[] = [];
    const costs: number[] = [];
    const names = Array.from({ length: 13 }, (_, index) => `src/f${index}.ts`);

    const context = contextFor(root, {
      recordCost: async cost => {
        costs.push(cost);
        await Promise.resolve();
      },
      runAgent: async input => {
        const tools = typeof input.tools === `function` ? input.tools() : input.tools;
        const write = tools?.[`project`]?.[`write`];
        for (const name of names) {
          await write?.execute({ content: `export const n = 42;\n`, path: name });
        }

        return { answer: `Форма собрана.`, messages: [], stopped: false };
      },
      setView: async view => {
        views.push(view);
        await Promise.resolve();
      },
    });

    await plugin.run(context);

    const report = views.find(
      (view): view is { data: { files: string[]; reviewStatus: string }; kind: string } =>
        typeof view === `object` && view !== null && `kind` in view && view.kind === `report`,
    );

    expect(report?.data.files).toStrictEqual(names);
    expect(report?.data.reviewStatus).toBe(`unverified`);
    expect(costs).toStrictEqual([42]);
  });

  it(`does not publish a report after cancel`, async () => {
    const root = await mkdtemp(join(tmpdir(), `snappy-coding-`));
    const views: unknown[] = [];
    let reads = 0;

    const context = contextFor(root, {
      getTask: async () => {
        reads += 1;
        await Promise.resolve();

        return reads === 1 ? task : { ...task, status: `cancelled` };
      },
      runAgent: async input => {
        const tools = typeof input.tools === `function` ? input.tools() : input.tools;
        await tools?.[`project`]?.[`write`]?.execute({ content: `export const n = 42;\n`, path: `src/a.ts` });

        return { answer: `Форма собрана.`, messages: [], stopped: false };
      },
      setView: async view => {
        views.push(view);
        await Promise.resolve();
      },
    });

    await plugin.run(context);

    expect(
      views.some(view => typeof view === `object` && view !== null && `kind` in view && view.kind === `report`),
    ).toBe(false);
  });
});
