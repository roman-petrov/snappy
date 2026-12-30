/* @vitest-environment jsdom */
/* eslint-disable unicorn/no-null */
import type { TaskArtifact, TaskNode } from "@snappy/tasks";

import { act, cleanup, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));

const { $locale } = await import(`@snappy/ui`);
import { inRussianLocale } from "../test/RussianLocale";

const { usePaperImage } = await import(`./PaperImage.state`);
const { TaskBoardPreview, TaskDetailView } = await import(`../TaskViews`);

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

describe(`usePaperImage`, () => {
  it(`changes images in board order, resets zoom and stops at edges`, () =>
    inRussianLocale($locale, () => {
      const frames = [
        { id: `a`, title: `A`, url: `a` },
        { id: `b`, title: `B`, url: `b` },
      ];

      const { result } = renderHook(() => usePaperImage(frames, `a`));
      act(() => result.current.show());
      act(() => result.current.setScale(2));
      act(() => result.current.change(1));
      expect(result.current.scale).toBe(1);
      expect(result.current.frame?.id).toBe(`b`);
      act(() => result.current.change(1));
      expect(result.current.frame?.id).toBe(`b`);
      act(() => result.current.change(-1));
      expect(result.current.frame?.id).toBe(`a`);
    }));
});
describe(`TaskDetailView`, () => {
  it(`localizes a connection timeout on both surfaces without rewriting a successful answer`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const text = `ETIMEDOUT: Unable to connect.`;
      const task = node({ status: `failed`, view: { kind: `text`, text } });
      render(<TaskBoardPreview task={task} variant="history" />);
      render(<TaskDetailView task={task} />);
      expect(screen.getAllByText(/Сервис не ответил вовремя/u)).toHaveLength(2);
      expect(screen.queryByText(text)).toBeNull();
      render(<TaskBoardPreview task={{ ...task, status: `done` }} variant="history" />);
      expect(screen.getByText(text)).toBeDefined();
      cleanup();
    }));

  it(`keeps stopped and paused progress distinct from live work`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const view = render(<TaskDetailView task={node({ status: `paused`, view: { kind: `progress` } })} />);
      expect(screen.getByText(`Пауза`)).toBeDefined();
      view.rerender(<TaskDetailView task={node({ status: `cancelled`, view: { kind: `progress` } })} />);
      expect(screen.getByText(`Остановлено`)).toBeDefined();
      expect(screen.queryByRole(`progressbar`)).toBeNull();
      cleanup();
    }));

  it(`hides stale running details while a task is queued`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      render(
        <TaskDetailView
          task={node({
            status: `queued`,
            steps: [{ detail: `Старое пояснение`, id: `old`, status: `running`, title: `Старый этап` }],
            view: { kind: `progress` },
          })}
        />,
      );
      expect(screen.getByRole(`status`).textContent).toBe(`В очереди`);
      cleanup();
    }));

  it(`shows the current work stage for a running task`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      render(
        <TaskDetailView
          task={node({
            currentStepId: `stage-1`,
            status: `running`,
            steps: [{ id: `stage-1`, status: `running`, title: `Собираю результат` }],
            view: { detail: `Старое состояние`, kind: `progress`, progress: 0.92 },
          })}
        />,
      );
      expect(screen.getByRole(`status`).textContent).toContain(`Работаю`);
      expect(screen.getByRole(`status`).textContent).toContain(`Собираю результат`);
      expect(screen.queryByRole(`progressbar`)).toBeNull();
      cleanup();
    }));

  it(`shows one report and marks an empty review as unverified`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      render(
        <TaskDetailView
          task={node({
            artifacts: [
              artifact({ id: `r-1`, kind: `review`, metadata: { files: [`src/a.ts`] }, text: ``, title: `Ревью` }),
            ],
            view: { kind: `text`, text: `Форма собрана.\n\n**Ревью:** `, title: `Готово` },
          })}
        />,
      );

      expect(screen.getByText(`Что сделано`).textContent).toBe(`Что сделано`);
      expect(screen.getByText(`Форма собрана.`).textContent).toBe(`Форма собрана.`);
      expect(screen.getByText(`Не проверено`).textContent).toBe(`Не проверено`);
      expect(screen.queryByText(`Принято`)).toBeNull();
      expect(screen.getAllByText(`Ревью`)).toHaveLength(1);
      expect(screen.getByText(`Нет данных о проверках`).textContent).toBe(`Нет данных о проверках`);
      cleanup();
    }));

  it(`switches the preview and download together without changing the saved result`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const previous = `/api/task-image/task-1/one.jpeg`;
      const latest = `/api/task-image/task-1/two.png`;

      const task = node({
        artifacts: [
          artifact({ id: `one`, kind: `image`, title: `Первая`, url: previous }),
          artifact({ id: `two`, kind: `image`, title: `Вторая`, url: latest }),
        ],
        pluginId: `image`,
        view: { kind: `image`, title: `Вторая`, url: latest },
      });
      render(<TaskDetailView task={task} />);
      const download = () => screen.getByRole(`link`, { name: /Скачать/u }).getAttribute(`href`);
      expect(download()).toBe(latest);
      fireEvent.click(screen.getByRole(`button`, { name: /Версия 1/u }));
      expect(download()).toBe(previous);
      fireEvent.click(screen.getByRole(`button`, { name: `Сравнить` }));
      expect(screen.queryByRole(`link`, { name: /Скачать/u })).toBeNull();
      const slider = screen.getByRole(`slider`);
      fireEvent.keyDown(slider, { key: `End` });
      expect(slider).toHaveProperty(`valueAsNumber`, 100);
      fireEvent.click(screen.getByRole(`button`, { name: `Завершить сравнение` }));
      expect(screen.getByRole(`img`, { name: `Первая` }).getAttribute(`src`)).toBe(previous);
      fireEvent.click(screen.getByRole(`button`, { name: `Последняя` }));
      expect(download()).toBe(latest);
      expect(task.view.url).toBe(latest);
    }));

  it(`does not render unsafe image urls`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskDetailView
          task={node({ view: { kind: `image`, title: `Кадр`, url: [`javascript`, `alert(1)`].join(`:`) } })}
        />,
      );

      expect(container.querySelector(`img`)).toBeNull();
      expect(screen.getByText(`Ссылку нельзя открыть`).textContent).toBe(`Ссылку нельзя открыть`);
      cleanup();
    }));

  it(`shows a finished image as the main result with download`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskDetailView
          task={node({
            pluginId: `image`,
            view: { kind: `image`, title: `Открытка`, url: `https://example.test/card.png` },
          })}
        />,
      );

      const image = container.querySelector(`img`);

      expect(image?.getAttribute(`src`)).toBe(`https://example.test/card.png`);
      expect(image?.className.includes(`detailImage`)).toBe(true);
      expect(screen.getByRole(`link`, { name: `Скачать` }).getAttribute(`href`)).toBe(`https://example.test/card.png`);
      cleanup();
    }));

  it(`promotes a text-task image artifact to the main canvas`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskDetailView
          task={node({
            artifacts: [
              artifact({
                id: `img-1`,
                kind: `image`,
                mime: `image/png`,
                title: `Открытка`,
                url: `https://example.test/card.png`,
              }),
            ],
            pluginId: `general`,
            view: { kind: `text`, text: `Поздравляю с днём рождения!`, title: `Готово` },
          })}
        />,
      );

      const image = container.querySelector(`img`);

      expect(image?.className.includes(`detailImage`)).toBe(true);
      expect(image?.className.includes(`artifactPreview`)).toBe(false);
      expect(screen.getByText(`Поздравляю с днём рождения!`).textContent).toBe(`Поздравляю с днём рождения!`);
      expect(screen.getByRole(`link`, { name: `Скачать` }).getAttribute(`href`)).toBe(`https://example.test/card.png`);
      cleanup();
    }));

  it(`renders review markdown instead of raw markers`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      render(
        <TaskDetailView
          task={node({
            view: {
              data: { files: [`src/a.ts`], review: `## Край\n\n**Нет теста.**`, reviewStatus: `notes` },
              kind: `report`,
              text: `Калькулятор собран.`,
              title: `Готово`,
            },
          })}
        />,
      );

      expect(screen.queryByText(`## Край`)).toBeNull();
      expect(screen.getByText(`Край`).textContent).toBe(`Край`);
      expect(screen.queryByText(`**Нет теста.**`)).toBeNull();
      expect(screen.getByText(`Нет теста.`).textContent).toBe(`Нет теста.`);
      cleanup();
    }));

  it(`shows a preview link when the report has a preview url`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      render(
        <TaskDetailView
          task={node({
            view: {
              data: { previewUrl: `https://example.test/preview` },
              kind: `report`,
              text: `Готово.`,
              title: `Готово`,
            },
          })}
        />,
      );

      expect(screen.getByRole(`link`, { name: `Открыть превью` }).getAttribute(`href`)).toBe(
        `https://example.test/preview`,
      );
      cleanup();
    }));
});

describe(`TaskBoardPreview`, () => {
  it(`shows an animated work paper with the current stage and no estimated percentage`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskBoardPreview
          task={node({
            currentStepId: `stage-2`,
            status: `running`,
            steps: [{ id: `stage-2`, status: `running`, title: `Проверяю результат` }],
            view: { kind: `progress`, progress: 0.73, title: `Старый этап` },
          })}
          variant="active"
        />,
      );
      expect(screen.getByRole(`status`).textContent).toContain(`Проверяю результат`);
      expect(container.querySelector(`progress`)).toBeNull();
      expect(container.querySelector(`[class*="paperGlint"]`)).not.toBeNull();
      cleanup();
    }));

  it(`labels queued tasks without implying that work has started`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      render(<TaskBoardPreview task={node({ status: `queued`, view: { kind: `text` } })} variant="active" />);
      expect(screen.getByRole(`status`).textContent).toContain(`В очереди`);
      cleanup();
    }));

  it(`shows readable headings and table content in history`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskBoardPreview
          task={node({ view: { kind: `text`, text: `## **Фильмы**\n| Кино | Год |\n|---|---|\n| Пример | 2020 |` } })}
          variant="history"
        />,
      );
      expect(container.querySelector(`strong`)?.textContent).toBe(`Фильмы`);
      expect(container.textContent).toContain(`Кино · Год Пример · 2020`);
      cleanup();
    }));

  it(`shows a safe image artifact when the text view has no image url`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskBoardPreview
          task={node({
            artifacts: [
              artifact({
                id: `img-1`,
                kind: `image`,
                mime: `image/png`,
                title: `Открытка`,
                url: `https://example.test/card.png`,
              }),
            ],
            pluginId: `general`,
            view: { kind: `text`, text: `Поздравляю с днём рождения!`, title: `Готово` },
          })}
        />,
      );

      expect(container.querySelector(`img`)?.getAttribute(`src`)).toBe(`https://example.test/card.png`);
      cleanup();
    }));

  it(`does not render an unsafe image url on the board`, () =>
    inRussianLocale($locale, () => {
      cleanup();
      const { container } = render(
        <TaskBoardPreview
          task={node({ view: { kind: `image`, title: `Кадр`, url: [`javascript`, `alert(1)`].join(`:`) } })}
        />,
      );

      expect(container.querySelector(`img`)).toBeNull();
      cleanup();
    }));
});
