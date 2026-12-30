/* @vitest-environment jsdom */
import type { SpeechRecognizerOptions } from "@snappy/browser";

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { recognize } = vi.hoisted(() => ({
  recognize: vi.fn<(options: SpeechRecognizerOptions) => () => Promise<void>>(),
}));

await vi.doMock(`@snappy/browser`, () => ({ Speech: { recognize } }));

const { useSpeechRecognition } = await import(`./useSpeechRecognition`);

const resetRecognize = () => {
  recognize.mockReset();
  recognize.mockImplementation(() => async () => {
    await Promise.resolve();
  });
};

describe(`useSpeechRecognition`, () => {
  it(`isolates callbacks after a natural end and allows a new session`, () => {
    resetRecognize();
    const onText = vi.fn();
    const { result } = renderHook(useSpeechRecognition);
    act(() => {
      result.current.start({ lang: `en`, onText });
    });
    const first = recognize.mock.calls[0]?.[0];
    act(() => first?.onEnd?.());
    expect(result.current.listening).toBe(false);
    act(() => {
      result.current.start({ lang: `en`, onText });
    });
    act(() => {
      first?.onText(`late`);
      first?.onError?.(`network`);
      first?.onEnd?.();
      recognize.mock.calls[1]?.[0].onText(`new`);
    });
    expect(result.current.listening).toBe(true);
    expect(result.current.error).toBeUndefined();
    expect(onText).toHaveBeenCalledTimes(1);
    expect(onText).toHaveBeenCalledWith(`new`);
  });

  it(`clears listening when recognition is aborted`, () => {
    resetRecognize();
    const { result } = renderHook(useSpeechRecognition);

    act(() => {
      result.current.start({ lang: `en`, onText: vi.fn() });
    });

    expect(result.current.listening).toBe(true);

    const options = recognize.mock.calls[0]?.[0];

    act(() => {
      options?.onError?.(`aborted`);
    });

    expect(result.current.listening).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it(`records a recognition error and stops listening`, () => {
    resetRecognize();
    const onError = vi.fn();
    const { result } = renderHook(useSpeechRecognition);

    act(() => {
      result.current.start({ lang: `en`, onError, onText: vi.fn() });
    });

    const options = recognize.mock.calls[0]?.[0];

    act(() => {
      options?.onError?.(`network`);
    });

    expect(result.current.listening).toBe(false);
    expect(result.current.error).toBe(`network`);
    expect(onError).toHaveBeenCalledWith(`network`);
  });
});
