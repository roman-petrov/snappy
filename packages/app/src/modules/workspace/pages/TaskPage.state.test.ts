/* @vitest-environment jsdom */
/* eslint-disable unicorn/no-null */
import type { TaskHumanRequest, TaskNode } from "@snappy/tasks";

import { $locale } from "@snappy/ui";
import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { workspaceCopy } from "../../../locales/WorkspaceLocale";

const withRussianLocale =
  <Result>(test: () => Result) =>
  async () => {
    const previousLocale = $locale();
    $locale.set(`ru`);
    try {
      await test();
    } finally {
      $locale.set(previousLocale);
    }
  };

const api = vi.hoisted(() => ({
  answer: vi.fn(),
  get: vi.fn(),
  message: vi.fn(),
  on: vi.fn(() => () => undefined),
  pause: vi.fn(),
  resume: vi.fn(),
  stop: vi.fn(),
}));

await vi.doMock(`@snappy/app-router`, () => ({ useRouterGo: () => vi.fn() }));

await vi.doMock(`../../../data`, () => ({
  r: {
    onReconnect: () => () => undefined,
    settings: () => [undefined, vi.fn()],
    tasks: {
      answer: api.answer,
      events: { on: api.on },
      get: api.get,
      message: api.message,
      pause: api.pause,
      resume: api.resume,
      setAutonomy: vi.fn(),
      setModel: vi.fn(),
      stop: api.stop,
    },
  },
}));

const { useTaskPageState } = await import(`./TaskPage.state`);
const testAccount = { id: `` };

const human = (input: Partial<TaskHumanRequest> & Pick<TaskHumanRequest, `id` | `question`>): TaskHumanRequest => ({
  answer: null,
  answeredAt: null,
  createdAt: `2026-01-01T00:00:00.000Z`,
  kind: `question`,
  options: [],
  sourceRunId: null,
  sourceTaskId: null,
  status: `pending`,
  taskId: `task-1`,
  ...input,
});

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
  title: `Лендинг`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: testAccount.id,
  view: { kind: `progress`, title: `Пишу код` },
  ...input,
});

const resetApi = () => {
  api.answer.mockReset();
  api.get.mockReset();
  api.message.mockReset();
  api.pause.mockReset();
  api.resume.mockReset();
  api.stop.mockReset();
  Object.defineProperty(window, `visualViewport`, { configurable: true, value: null });
  window.dispatchEvent(new Event(`online`));
};

const load = async (taskId: string) => {
  const hook = renderHook(({ id }: { id: string }) => useTaskPageState(id), { initialProps: { id: taskId } });
  await waitFor(() => {
    expect(hook.result.current.loading).toBe(false);
  });

  return hook;
};

describe(`useTaskPageState`, () => {
  it(
    `shows a root question and locks the composer`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(
        node({ humans: [human({ id: `h-root`, question: `Стек?`, sourceTaskId: `task-1` })], status: `waiting_human` }),
      );

      const { result } = await load(`task-1`);

      expect(result.current.pending.map(item => item.id)).toStrictEqual([`h-root`]);
      expect(result.current.questionSource(`task-1`)).toBe(`Вопрос Snappy`);
      expect(result.current.composerDisabled).toBe(true);
      expect(workspaceCopy(result.current.composerPlaceholder)).toBe(`Сначала ответьте на вопрос`);
    }),
  );

  it(
    `keeps the child composer open when the hosted question cannot be loaded`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      const child = node({
        id: `child-1`,
        parentTaskId: `task-1`,
        rootTaskId: `task-1`,
        status: `waiting_human`,
        title: `Макет`,
      });
      api.get.mockImplementation(async ({ id }: { id: string }) => {
        await Promise.resolve();

        return id === `child-1` ? child : undefined;
      });

      const { result } = await load(`child-1`);

      expect(result.current.pending).toHaveLength(0);
      expect(result.current.composerDisabled).toBe(false);
      expect(workspaceCopy(result.current.composerPlaceholder)).toBe(`Новая формулировка задачи…`);
    }),
  );

  it(
    `shows a hosted child question on the child page and keeps the card as the answer path`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      const child = node({
        id: `child-1`,
        parentTaskId: `task-1`,
        rootTaskId: `task-1`,
        status: `waiting_human`,
        title: `Макет`,
      });

      const root = node({
        children: [child],
        humans: [
          human({ id: `h-root`, question: `Стек?`, sourceTaskId: `task-1` }),
          human({ id: `h-child`, question: `Цвет?`, sourceTaskId: `child-1` }),
          human({ id: `h-sib`, question: `Шрифт?`, sourceTaskId: `child-2` }),
        ],
        status: `waiting_human`,
      });
      api.get.mockImplementation(async ({ id }: { id: string }) => {
        await Promise.resolve();

        return id === `child-1` ? child : root;
      });

      const { result } = await load(`child-1`);

      expect(result.current.pending.map(item => item.id)).toStrictEqual([`h-child`]);
      expect(result.current.questionSource(`child-1`)).toBe(`Вопрос от подзадачи «Макет»`);
      expect(result.current.composerDisabled).toBe(true);
      expect(workspaceCopy(result.current.composerHint ?? ``)).toBe(`Ответ пишите в карточке выше`);
      act(() => {
        result.current.setDraft(`Синий`);
      });
      await act(async () => {
        await expect(result.current.send({ attachments: [] })).resolves.toBe(false);
      });
      expect(api.message).not.toHaveBeenCalled();
    }),
  );

  it(
    `asks for an answer while the parent snapshot is still running`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      const child = node({
        id: `child-1`,
        parentTaskId: `task-1`,
        rootTaskId: `task-1`,
        status: `waiting_human`,
        title: `Макет`,
      });
      api.get.mockResolvedValue(
        node({
          children: [child],
          humans: [human({ id: `h-child`, question: `Цвет?`, sourceTaskId: `child-1` })],
          status: `running`,
        }),
      );

      const { result } = await load(`task-1`);

      expect(result.current.happening).toBe(`Нужен ваш ответ`);
      expect(workspaceCopy(result.current.statusText)).toBe(`Нужен ответ`);
      expect(result.current.pending).toHaveLength(1);
      expect(result.current.canPause).toBe(true);
    }),
  );

  it(
    `exposes pause resume and stop from the real task status`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(node({ status: `paused` }));

      const paused = await load(`task-1`);

      expect(paused.result.current.canPause).toBe(false);
      expect(paused.result.current.canResume).toBe(true);
      expect(paused.result.current.canStop).toBe(true);
      expect(paused.result.current.stageHalted).toBe(true);
      paused.unmount();

      api.get.mockResolvedValue(node({ status: `failed` }));
      const failed = await load(`task-1`);

      expect(failed.result.current.canResume).toBe(true);
      expect(failed.result.current.stageHalted).toBe(true);
      expect(workspaceCopy(failed.result.current.composerPlaceholder)).toBe(`Новая формулировка задачи…`);
    }),
  );

  it(
    `keeps the clarification draft and shows the send error`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(node({ status: `running` }));
      api.message.mockRejectedValue(new Error(`Не удалось отправить сообщение`));

      const { result } = await load(`task-1`);
      act(() => {
        result.current.setDraft(`Уточни отступы`);
      });
      await act(async () => {
        await result.current.send({ attachments: [] });
      });

      expect(result.current.draft).toBe(`Уточни отступы`);
      expect(workspaceCopy(result.current.error ?? ``)).toBe(`Не удалось отправить сообщение`);
      expect(workspaceCopy(result.current.composerHint ?? ``)).toBe(`Не удалось отправить сообщение`);
    }),
  );

  it(
    `sends a file when the composer draft is empty`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(node());
      api.message.mockResolvedValue(undefined);
      const attachment = { mime: `text/plain`, name: `notes.txt`, size: 42 };
      const { result } = await load(`task-1`);

      await act(async () => {
        await expect(result.current.send({ attachments: [attachment] })).resolves.toBe(true);
      });

      expect(api.message).toHaveBeenCalledWith({
        attachments: [attachment],
        content: workspaceCopy({ key: `inspectFiles` }),
        id: `task-1`,
      });
    }),
  );

  it(
    `keeps the answer path open when submitAnswer fails`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(
        node({ humans: [human({ id: `h-root`, question: `Стек?` })], status: `waiting_human` }),
      );
      api.answer.mockRejectedValue(new Error(`Не удалось отправить ответ`));

      const { result } = await load(`task-1`);
      const [request] = result.current.pending;
      if (request === undefined) {
        throw new Error(`missing request`);
      }
      await act(async () => {
        await expect(result.current.submitAnswer(request, `React`)).rejects.toThrow(`Не удалось отправить ответ`);
      });
      await waitFor(() => {
        expect(workspaceCopy(result.current.error ?? ``)).toBe(`Не удалось отправить ответ`);
      });

      expect(result.current.pending).toHaveLength(1);
      expect(result.current.composerDisabled).toBe(true);
    }),
  );

  it(
    `does not send an already answered question again`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(
        node({ humans: [human({ id: `h-root`, question: `Стек?`, sourceTaskId: `task-1` })], status: `waiting_human` }),
      );
      api.answer.mockResolvedValue(undefined);

      const { result } = await load(`task-1`);
      const [request] = result.current.pending;
      if (request === undefined) {
        throw new Error(`missing request`);
      }
      await act(async () => {
        await result.current.submitAnswer(request, `React`);
      });
      await act(async () => {
        await result.current.submitAnswer(request, `Vue`);
      });
      await act(async () => {
        await result.current.submitAnswer({ ...request, status: `answered` }, `Svelte`);
      });

      expect(api.answer).toHaveBeenCalledTimes(1);
    }),
  );

  it(
    `blocks send while offline and restores the composer after reconnect`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(node({ status: `running` }));

      const { result } = await load(`task-1`);
      act(() => {
        result.current.setDraft(`Уточни цвет`);
        window.dispatchEvent(new Event(`offline`));
      });

      expect(result.current.offline).toBe(true);
      expect(result.current.composerDisabled).toBe(true);
      expect(workspaceCopy(result.current.composerHint ?? ``)).toBe(
        `Нет сети. Сообщение можно отправить после восстановления.`,
      );
      await act(async () => {
        await expect(result.current.send({ attachments: [] })).resolves.toBe(false);
      });
      expect(api.message).not.toHaveBeenCalled();
      expect(result.current.draft).toBe(`Уточни цвет`);

      act(() => {
        window.dispatchEvent(new Event(`online`));
      });
      expect(result.current.offline).toBe(false);
      expect(result.current.composerDisabled).toBe(false);
    }),
  );

  it(
    `restores an in-memory draft after remount and clears it after send`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockImplementation(async ({ id }: { id: string }) => {
        await Promise.resolve();

        return node({ id, rootTaskId: id, status: `running` });
      });
      api.message.mockResolvedValue(undefined);

      const first = await load(`task-1`);
      act(() => {
        first.result.current.setDraft(`Черновик уточнения`);
      });
      first.unmount();

      const second = await load(`task-1`);
      await waitFor(() => {
        expect(second.result.current.draft).toBe(`Черновик уточнения`);
      });
      await act(async () => {
        await second.result.current.send({ attachments: [] });
      });

      expect(second.result.current.draft).toBe(``);
      second.unmount();

      const third = await load(`task-1`);
      expect(third.result.current.draft).toBe(``);
    }),
  );

  it(
    `keeps another task draft when switching pages or finishing send later`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockImplementation(async ({ id }: { id: string }) => {
        await Promise.resolve();

        return node({ id, rootTaskId: id, status: `running`, title: id });
      });
      const pending = Promise.withResolvers<undefined>();
      api.message.mockImplementation(async () => pending.promise);

      const hook = await load(`task-1`);
      act(() => {
        hook.result.current.setDraft(`Черновик первой`);
      });

      let sending: Promise<boolean> | undefined;
      act(() => {
        sending = hook.result.current.send({ attachments: [] });
      });
      hook.rerender({ id: `task-2` });
      await waitFor(() => {
        expect(hook.result.current.loading).toBe(false);
        expect(hook.result.current.task?.id).toBe(`task-2`);
      });
      act(() => {
        hook.result.current.setDraft(`Черновик второй`);
      });

      pending.resolve(undefined);
      await act(async () => {
        await sending;
      });

      expect(hook.result.current.draft).toBe(`Черновик второй`);

      hook.rerender({ id: `task-1` });
      await waitFor(() => {
        expect(hook.result.current.task?.id).toBe(`task-1`);
      });
      expect(hook.result.current.draft).toBe(``);
    }),
  );

  it(
    `loads the next task and clears acting when the id changes`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockImplementation(async ({ id }: { id: string }) => {
        await Promise.resolve();

        return node({ id, rootTaskId: id, status: `running`, title: id === `task-1` ? `Первая` : `Вторая` });
      });
      const pending = Promise.withResolvers<undefined>();
      api.pause.mockImplementation(async () => pending.promise);

      const hook = await load(`task-1`);
      expect(hook.result.current.task?.title).toBe(`Первая`);
      act(() => {
        void hook.result.current.pause();
      });
      expect(hook.result.current.acting).toBe(true);

      hook.rerender({ id: `task-2` });
      await waitFor(() => {
        expect(hook.result.current.loading).toBe(false);
        expect(hook.result.current.task?.id).toBe(`task-2`);
      });

      expect(hook.result.current.task?.title).toBe(`Вторая`);
      expect(hook.result.current.acting).toBe(false);
      pending.resolve(undefined);
    }),
  );

  it(
    `does not keep a draft for an unknown user`,
    withRussianLocale(async () => {
      testAccount.id = crypto.randomUUID();
      resetApi();
      api.get.mockResolvedValue(node({ status: `running`, userId: `` }));

      const first = await load(`task-1`);
      act(() => {
        first.result.current.setDraft(`Текст без пользователя`);
      });
      first.unmount();

      const second = await load(`task-1`);
      expect(second.result.current.draft).toBe(``);
    }),
  );
});
