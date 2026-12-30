/* @vitest-environment jsdom */
/* eslint-disable unicorn/no-null */
import type { TaskNode } from "@snappy/tasks";
import type { ReactNode } from "react";

import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({ get: vi.fn(), on: vi.fn(() => () => undefined) }));

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));

const { $locale } = await import(`@snappy/ui`);

const withRussianLocale =
  <Result,>(test: () => Result) =>
  async () => {
    const previousLocale = $locale();
    $locale.set(`ru`);
    try {
      await test();
    } finally {
      $locale.set(previousLocale);
    }
  };

await vi.doMock(`../../../components`, () => ({
  AppShell: ({ children, title }: { children: ReactNode; title?: ReactNode }) => (
    <div>
      <div>{title}</div>
      {children}
    </div>
  ),
}));

await vi.doMock(`../../../data`, () => ({
  r: {
    onReconnect: () => () => undefined,
    settings: () => [undefined, vi.fn()],
    tasks: {
      answer: vi.fn(),
      events: { on: api.on },
      get: api.get,
      message: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      setAutonomy: vi.fn(),
      setModel: vi.fn(),
      stop: vi.fn(),
    },
  },
}));

await vi.doMock(`@snappy/sdk/composer`, () => ({ Composer: () => undefined }));
await vi.doMock(`@snappy/sdk/registry`, () => ({ pluginShortName: () => undefined, useTaskPlugin: () => undefined }));
await vi.doMock(`@snappy/sdk/task-views`, () => ({ TaskDetailView: () => undefined }));

const { TaskPage } = await import(`./TaskPage`);

const node = (input: Partial<TaskNode> = {}): TaskNode => ({
  artifacts: [],
  autonomy: `collaborative`,
  budgetRub: null,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: `write`,
  finishedAt: null,
  goal: `Сделать страницу`,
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
  status: `running`,
  steps: [{ id: `write`, status: `running`, title: `Код` }],
  title: `Первая`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user-1`,
  view: { kind: `progress`, title: `Пишу код` },
  ...input,
});

describe(`TaskPage`, () => {
  it(
    `shows the live step and its published detail even if the current id is stale`,
    withRussianLocale(async () => {
      api.get.mockResolvedValue(
        node({
          currentStepId: `plan`,
          steps: [
            { id: `plan`, status: `done`, title: `План` },
            { detail: `Обновляю форму`, id: `write`, status: `running`, title: `Код` },
          ],
        }),
      );
      Object.defineProperty(window, `visualViewport`, { configurable: true, value: null });
      const view = render(<TaskPage taskId="task-1" />);
      try {
        const disclosure = await view.findByRole(`button`, { name: /Этапы задачи/u });
        fireEvent.click(disclosure);
        const step = view.getByRole(`button`, { name: /Код/u });
        expect(step.getAttribute(`aria-current`)).toBe(`step`);
        fireEvent.click(step);
        expect(step.textContent).toContain(`Обновляю форму`);
        fireEvent.click(disclosure);
        expect(view.queryByText(`Обновляю форму`)).toBeNull();
      } finally {
        cleanup();
      }
    }),
  );

  it(
    `renders the next task title when the id changes`,
    withRussianLocale(async () => {
      api.get.mockImplementation(async ({ id }: { id: string }) => {
        await Promise.resolve();

        return node({
          id,
          parentTaskId: id === `task-2` ? `task-1` : null,
          rootTaskId: `task-1`,
          title: id === `task-1` ? `Первая` : `Вторая`,
        });
      });
      Object.defineProperty(window, `visualViewport`, { configurable: true, value: null });

      const view = render(<TaskPage taskId="task-1" />);

      try {
        await waitFor(() => {
          expect(view.getByText(`Первая`).textContent).toBe(`Первая`);
        });

        view.rerender(<TaskPage taskId="task-2" />);

        await waitFor(() => {
          expect(view.getByText(`Вторая`).textContent).toBe(`Вторая`);
        });
        expect(view.queryByText(`Первая`)).toBeNull();
        expect(view.getByText(`К родительской задаче`).textContent).toBe(`К родительской задаче`);
      } finally {
        cleanup();
      }
    }),
  );
});
