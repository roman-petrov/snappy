/* @vitest-environment node */
import type { TaskHumanRequest, TaskNode, TaskPluginInfo } from "@snappy/tasks";

import { describe, expect, it } from "vitest";

import { TaskBoard } from "./TaskBoard";

const {
  canConnectLocalFolder,
  collectExamples,
  composerFocusAllowed,
  partitionBoard,
  showComposerExamples,
  worksCount,
  workspacePanel,
} = TaskBoard;

const absent = ((): null => {
  const value: unknown = JSON.parse(`null`);
  if (value !== null) {
    throw new Error(`expected null`);
  }

  return value;
})();

const task = (
  patch: Partial<Omit<TaskNode, `projectId`>> &
    Pick<TaskNode, `id` | `status`> & { projectId?: TaskNode[`projectId`] | undefined },
): TaskNode => ({
  artifacts: [],
  autonomy: `auto`,
  budgetRub: absent,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: absent,
  finishedAt: absent,
  goal: `Goal ${patch.id}`,
  humans: [],
  messages: [],
  model: absent,
  models: {},
  parentRunId: absent,
  parentTaskId: absent,
  pluginId: `general`,
  projectId: absent,
  rootTaskId: patch.id,
  spentRub: 42,
  steps: [],
  title: `Title ${patch.id}`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user`,
  view: { kind: `progress` },
  ...patch,
});

const request = (id: string, taskId: string): TaskHumanRequest => ({
  answer: absent,
  answeredAt: absent,
  createdAt: `2026-01-01T00:00:00.000Z`,
  id,
  kind: `question`,
  options: [],
  question: `Question ${id}`,
  sourceRunId: absent,
  sourceTaskId: taskId,
  status: `pending`,
  taskId,
});

describe(`partitionBoard questions`, () => {
  it(`collects pending questions from the task tree`, () => {
    const child = task({
      humans: [request(`q2`, `child`)],
      id: `child`,
      parentTaskId: `root`,
      status: `waiting_human`,
    });

    const root = task({ children: [child], humans: [request(`q1`, `root`)], id: `root`, status: `waiting_human` });

    expect(partitionBoard([root], `all`).needs.map(item => item.request.id)).toStrictEqual([`q1`, `q2`]);
  });

  it(`skips answered questions`, () => {
    const answered = { ...request(`q1`, `root`), status: `answered` as const };
    const root = task({ humans: [answered], id: `root`, status: `running` });

    expect(partitionBoard([root], `all`).needs).toStrictEqual([]);
  });
});

describe(`partitionBoard filters`, () => {
  it(`keeps project work and personal tasks in their chips`, () => {
    const coding = task({ id: `c`, pluginId: `coding`, projectId: `p1`, status: `running` });
    const personal = task({ id: `g`, pluginId: `general`, status: `done` });

    expect(partitionBoard([coding], `all`).visible).toHaveLength(1);
    expect(partitionBoard([coding], `work`).visible).toHaveLength(1);
    expect(partitionBoard([coding], `projects`).visible).toHaveLength(1);
    expect(partitionBoard([coding], `personal`).visible).toHaveLength(0);
    expect(partitionBoard([personal], `personal`).visible).toHaveLength(1);
    expect(partitionBoard([personal], `work`).visible).toHaveLength(0);
    expect(partitionBoard([personal], `projects`).visible).toHaveLength(0);
  });

  it(`treats missing or empty projectId as no project`, () => {
    const missing = task({ id: `g`, pluginId: `general`, projectId: undefined, status: `done` });
    const empty = task({ id: `i`, pluginId: `image`, projectId: ``, status: `done` });
    const coding = task({ id: `c`, pluginId: `coding`, projectId: undefined, status: `done` });

    expect(partitionBoard([missing], `personal`).visible).toHaveLength(1);
    expect(partitionBoard([missing], `work`).visible).toHaveLength(0);
    expect(partitionBoard([missing], `projects`).visible).toHaveLength(0);
    expect(partitionBoard([empty], `personal`).visible).toHaveLength(1);
    expect(partitionBoard([empty], `projects`).visible).toHaveLength(0);
    expect(partitionBoard([coding], `work`).visible).toHaveLength(1);
    expect(partitionBoard([coding], `personal`).visible).toHaveLength(0);
    expect(partitionBoard([coding], `projects`).visible).toHaveLength(0);
  });
});

describe(`partitionBoard`, () => {
  it(`puts waiting work first and keeps finished tasks in history`, () => {
    const board = partitionBoard(
      [
        task({ id: `run`, status: `running` }),
        task({ humans: [request(`q`, `wait`)], id: `wait`, status: `waiting_human` }),
        task({ id: `done`, status: `done` }),
      ],
      `all`,
    );

    expect(board.needs).toHaveLength(1);
    expect(board.active.map(item => item.id)).toStrictEqual([`wait`, `run`]);
    expect(board.history.map(item => item.id)).toStrictEqual([`done`]);
  });

  it(`keeps paused work active and returns every loaded finished task`, () => {
    const finished = Array.from({ length: 9 }, (_, index) => task({ id: `h${index}`, status: `done` }));
    const board = partitionBoard([task({ id: `pause`, status: `paused` }), ...finished], `all`);

    expect(board.active.map(item => item.id)).toStrictEqual([`pause`]);
    expect(board.history).toHaveLength(9);
    expect(board.history.map(item => item.id)).toStrictEqual(finished.map(item => item.id));
  });

  it(`keeps eight finished tasks when the loaded history is already short`, () => {
    const finished = Array.from({ length: 8 }, (_, index) => task({ id: `h${index}`, status: `done` }));
    const board = partitionBoard(finished, `all`);

    expect(board.history).toHaveLength(8);
  });

  it(`applies the personal chip before splitting the board`, () => {
    const board = partitionBoard(
      [
        task({ id: `code`, pluginId: `coding`, projectId: `p1`, status: `running` }),
        task({ id: `home`, pluginId: `general`, status: `running` }),
      ],
      `personal`,
    );

    expect(board.active.map(item => item.id)).toStrictEqual([`home`]);
    expect(board.visible.map(item => item.id)).toStrictEqual([`home`]);
  });

  it(`keeps finished personal tasks with undefined projectId on the personal chip`, () => {
    const board = partitionBoard(
      [
        task({ id: `hello`, pluginId: `general`, projectId: undefined, status: `done` }),
        task({ id: `code`, pluginId: `coding`, projectId: `p1`, status: `done` }),
      ],
      `personal`,
    );

    expect(board.history.map(item => item.id)).toStrictEqual([`hello`]);
    expect(board.visible.map(item => item.id)).toStrictEqual([`hello`]);
  });

  it(`applies the work chip before history search can see older loaded tasks`, () => {
    const personal = Array.from({ length: 8 }, (_, index) =>
      task({ id: `p${index}`, pluginId: `general`, status: `done`, title: `Личное ${index}` }),
    );

    const olderWork = task({
      id: `todo`,
      pluginId: `coding`,
      projectId: `p1`,
      status: `done`,
      title: `Разработай приложение TODO`,
    });

    const board = partitionBoard([...personal, olderWork], `work`);

    expect(board.history.map(item => item.id)).toStrictEqual([`todo`]);
  });
});

describe(`collectExamples`, () => {
  it(`falls back to starter hints when plugins have no examples`, () => {
    const plugins: TaskPluginInfo[] = [{ description: `d`, enabled: true, id: `general`, name: `General` }];

    const withExamples: TaskPluginInfo[] = [
      { description: `d`, enabled: true, examples: [`One`, `Two`], id: `general`, name: `General` },
    ];

    expect(collectExamples(plugins, undefined)).toHaveLength(4);
    expect(collectExamples(withExamples, `general`)).toStrictEqual([`One`, `Two`]);
  });

  it(`caps pooled plugin examples at four hints`, () => {
    const plugins: TaskPluginInfo[] = [
      { description: `d`, enabled: true, examples: [`A`, `B`, `C`], id: `general`, name: `General` },
      { description: `d`, enabled: true, examples: [`C`, `D`, `E`], id: `coding`, name: `Coding` },
    ];

    expect(collectExamples(plugins, undefined)).toStrictEqual([`A`, `B`, `C`, `D`]);
  });
});

describe(`workspacePanel`, () => {
  it(`maps history and projects hashes`, () => {
    expect(workspacePanel(`#history`)).toBe(`works`);
    expect(workspacePanel(`#projects`)).toBe(`projects`);
    expect(workspacePanel(``)).toBe(`works`);
    expect(workspacePanel(`#other`)).toBe(`works`);
  });
});

describe(`canConnectLocalFolder`, () => {
  it(`allows local hosts and rejects cloud hosts`, () => {
    expect(canConnectLocalFolder(`localhost`)).toBe(true);
    expect(canConnectLocalFolder(`127.0.0.1`)).toBe(true);
    expect(canConnectLocalFolder(`home.local`)).toBe(true);
    expect(canConnectLocalFolder(`app.home.local`)).toBe(false);
    expect(canConnectLocalFolder(`snappy.example`)).toBe(false);
  });
});

describe(`showComposerExamples`, () => {
  it(`shows starter examples only on an empty works board`, () => {
    expect(showComposerExamples(true, 4, `works`)).toBe(true);
    expect(showComposerExamples(false, 4, `works`)).toBe(false);
    expect(showComposerExamples(true, 0, `works`)).toBe(false);
    expect(showComposerExamples(true, 4, `projects`)).toBe(false);
  });
});

describe(`composerFocusAllowed`, () => {
  it(`blocks composer focus while a cover is open even if the hash is empty`, () => {
    expect(composerFocusAllowed(``, false)).toBe(true);
    expect(composerFocusAllowed(``, true)).toBe(false);
    expect(composerFocusAllowed(`#history`, false)).toBe(true);
    expect(composerFocusAllowed(`#projects`, false)).toBe(false);
    expect(composerFocusAllowed(`#history`, true)).toBe(false);
  });
});

describe(`worksCount`, () => {
  it(`declines the Russian work noun`, () => {
    expect(worksCount(1)).toBe(`1 работа`);
    expect(worksCount(3)).toBe(`3 работы`);
    expect(worksCount(5)).toBe(`5 работ`);
    expect(worksCount(11)).toBe(`11 работ`);
    expect(worksCount(21)).toBe(`21 работа`);
    expect(worksCount(22)).toBe(`22 работы`);
  });
});
