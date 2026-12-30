/* @vitest-environment jsdom */
/* eslint-disable unicorn/no-null */
import type { TaskNode } from "@snappy/tasks";

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type HistoryBoardProps, useHistoryBoardState } from "./HistoryBoard.state";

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

const props = (history: TaskNode[]): HistoryBoardProps => ({
  filter: `all`,
  hasMore: false,
  history,
  loading: history.length === 0,
  loadingMore: false,
  loadMore: () => undefined,
  onOpen: vi.fn(),
  projectNames: {},
});

describe(`useHistoryBoardState`, () => {
  it(`resets an empty search without removing saved work or changing layout`, () => {
    localStorage.clear();
    const onResetFilter = vi.fn();
    const { result } = renderHook(useHistoryBoardState, { initialProps: { ...props([node()]), onResetFilter } });
    act(() => result.current.toggleSaved(`task-1`));
    act(() => result.current.toggleList());
    act(() => {
      result.current.setScope(`media`);
      result.current.setPluginFilter(`coding`);
      result.current.setQuery(`missing`);
    });
    expect(result.current.notes).toHaveLength(0);
    act(() => result.current.resetFilters());
    expect(onResetFilter).toHaveBeenCalledTimes(1);
    expect(result.current.canReset).toBe(false);
    expect(result.current.list).toBe(false);
    expect(result.current.notes[0]?.saved).toBe(true);
  });

  it(`shows six works initially and searches past that limit`, () => {
    localStorage.clear();
    const recent = Array.from({ length: 6 }, (_, index) => node({ id: `work-${index}` }));
    const older = node({ id: `older`, title: `Старая открытка` });
    const { result } = renderHook(useHistoryBoardState, { initialProps: props([...recent, older]) });

    expect(result.current.notes.map(item => item.task.id)).toStrictEqual(recent.map(task => task.id));
    expect(result.current.showMore).toBe(true);

    act(() => result.current.toggleExpanded());
    expect(result.current.notes.at(-1)?.task.id).toBe(older.id);

    act(() => {
      result.current.toggleExpanded();
      result.current.setQuery(`  ОТКРЫТКА  `);
    });
    expect(result.current.notes.map(item => item.task.id)).toStrictEqual([older.id]);
  });

  it(`keeps a quiet workspace across visits and reveals matches during search`, () => {
    localStorage.clear();
    const initialProps = props([node({ title: `Garden` })]);
    const first = renderHook(useHistoryBoardState, { initialProps });
    act(() => first.result.current.toggleCollapsed());
    first.unmount();
    const { result } = renderHook(useHistoryBoardState, { initialProps });

    expect(result.current.collapsed).toBe(true);
    act(() => result.current.setQuery(`garden`));
    expect(result.current.collapsed).toBe(false);
    act(() => result.current.setQuery(``));
    expect(result.current.collapsed).toBe(true);
  });

  it(`keeps search and media filters during loading and finds nested work`, () => {
    localStorage.clear();
    const { rerender, result } = renderHook(useHistoryBoardState, { initialProps: props([]) });
    act(() => {
      result.current.setQuery(`  ОБЛАКА `);
      result.current.setScope(`media`);
    });
    rerender(
      props([
        node({ children: [node({ id: `child`, view: { kind: `image`, text: `Белые облака` } })] }),
        node({ id: `text`, title: `Облака` }),
        node({ id: `other`, view: { kind: `image`, text: `Дождь` } }),
      ]),
    );
    expect(result.current.notes.map(item => item.task.id)).toStrictEqual([`task-1`]);
  });

  it(`combines plugin and text filters and restores density and order`, () => {
    localStorage.clear();
    const initialProps = props([node(), node({ id: `second`, pluginId: `coding` })]);
    const { result, unmount } = renderHook(useHistoryBoardState, { initialProps });
    act(() => result.current.setPluginFilter(`coding`));
    expect(result.current.notes.map(note => note.task.id)).toStrictEqual([`second`]);
    act(() => result.current.setQuery(`no match`));
    expect(result.current.notes).toHaveLength(0);
    act(() => result.current.setOrder(`cost`));
    act(() => result.current.toggleSize());
    unmount();
    const restored = renderHook(useHistoryBoardState, { initialProps });
    expect(restored.result.current.large).toBe(true);
    expect(restored.result.current.order).toBe(`cost`);
    expect(restored.result.current.notes).toHaveLength(2);
  });

  it(`sorts without mutating the incoming board`, () => {
    localStorage.clear();
    const items = [node({ title: `Яблоко` }), node({ id: `second`, spentRub: 1, title: `Арбуз` })];
    const { result } = renderHook(useHistoryBoardState, { initialProps: props(items) });
    act(() => result.current.setOrder(`title`));
    expect(result.current.notes.at(0)?.task.id).toBe(`second`);
    act(() => result.current.setOrder(`cost`));
    expect(result.current.notes.at(0)?.task.id).toBe(`second`);
    act(() => result.current.setOrder(`recent`));
    expect(result.current.notes.at(0)?.task.id).toBe(`task-1`);
  });

  it(`remembers favorites and view separately for each account`, () => {
    localStorage.clear();
    const { rerender, result } = renderHook(useHistoryBoardState, { initialProps: props([node()]) });
    act(() => result.current.toggleSaved(`task-1`));
    act(() => result.current.toggleList());
    act(() => result.current.setScope(`saved`));
    rerender(props([node({ userId: `other` })]));
    expect(result.current.notes).toHaveLength(0);
    expect(result.current.list).toBe(true);
    rerender(props([node()]));
    expect(result.current.notes).toHaveLength(1);
    expect(result.current.list).toBe(false);
    act(() => result.current.toggleSaved(`task-1`));
    expect(result.current.notes).toHaveLength(0);
  });
});
