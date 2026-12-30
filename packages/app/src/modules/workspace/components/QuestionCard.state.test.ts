/* @vitest-environment jsdom */
/* eslint-disable unicorn/no-null */
import type { TaskHumanRequest } from "@snappy/tasks";

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useQuestionCardState } from "./QuestionCard.state";

const request = (input: Partial<TaskHumanRequest> = {}): TaskHumanRequest => ({
  answer: null,
  answeredAt: null,
  createdAt: `2026-01-01T00:00:00.000Z`,
  id: `h-1`,
  kind: `question`,
  options: [],
  question: `Какой цвет?`,
  sourceRunId: null,
  sourceTaskId: null,
  status: `pending`,
  taskId: `task-1`,
  ...input,
});

describe(`useQuestionCardState`, () => {
  it(`keeps the typed answer and shows the error when submit fails`, async () => {
    const onAnswer = vi.fn(async () => {
      await Promise.reject(new Error(`Не удалось отправить ответ`));
    });

    const { result } = renderHook(() => useQuestionCardState({ onAnswer, request: request() }));

    act(() => {
      result.current.setValue(`Синий`);
    });
    await act(async () => {
      await result.current.answer(`Синий`);
    });

    expect(result.current.value).toBe(`Синий`);
    expect(result.current.error).toBe(`Не удалось отправить ответ`);
    expect(result.current.busy).toBe(false);
  });

  it(`clears the answer after a successful submit`, async () => {
    const onAnswer = vi.fn(async () => {
      await Promise.resolve();
    });

    const { result } = renderHook(() => useQuestionCardState({ onAnswer, request: request() }));

    act(() => {
      result.current.setValue(`Синий`);
    });
    await act(async () => {
      await result.current.answer(`Синий`);
    });

    expect(onAnswer).toHaveBeenCalledWith(request(), `Синий`);
    expect(result.current.value).toBe(``);
    expect(result.current.error).toBeUndefined();
  });

  it(`does not submit the same question twice after a successful answer`, async () => {
    const onAnswer = vi.fn(async () => {
      await Promise.resolve();
    });

    const { result } = renderHook(() => useQuestionCardState({ onAnswer, request: request() }));

    await act(async () => {
      await result.current.answer(`Синий`);
    });
    await act(async () => {
      await result.current.answer(`Синий`);
    });

    expect(onAnswer).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe(true);
  });

  it(`ignores an already answered question`, async () => {
    const onAnswer = vi.fn(async () => {
      await Promise.resolve();
    });

    const { result } = renderHook(() => useQuestionCardState({ onAnswer, request: request({ status: `answered` }) }));

    await act(async () => {
      await result.current.answer(`Синий`);
    });

    expect(onAnswer).not.toHaveBeenCalled();
    expect(result.current.busy).toBe(true);
  });
});
