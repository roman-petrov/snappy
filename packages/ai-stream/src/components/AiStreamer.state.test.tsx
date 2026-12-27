/* @vitest-environment jsdom */
/* eslint-disable @typescript-eslint/no-floating-promises */
import { act, renderHook } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { useAiStreamerState } from "./AiStreamer.state";

vi.mock(`../themes`, () => ({ AiStreamTheme: { chat: { cn: ``, components: {} } } }));

type HarnessProps = { networkDone: boolean; text: string };

const useHarness = ({ networkDone, text }: HarnessProps) => {
  const [tailBusy, setTailBusy] = useState(false);
  const streaming = !networkDone || tailBusy;
  const state = useAiStreamerState({ onTailBusyChange: setTailBusy, streaming, text, theme: `chat` });

  return { ...state, streaming };
};

describe(`useAiStreamerState`, () => {
  it(`renders streamed text immediately`, () => {
    const { rerender, result } = renderHook(useHarness, { initialProps: { networkDone: false, text: `` } });

    expect(result.current.doc).toStrictEqual([]);

    rerender({ networkDone: false, text: `hello stream` });

    expect(result.current.doc).toStrictEqual([{ html: `<p>hello stream</p>\n`, kind: `html` }]);

    rerender({ networkDone: true, text: `hello stream` });

    expect(result.current.doc).toStrictEqual([{ html: `<p>hello stream</p>\n`, kind: `html` }]);
  });

  it(`keeps the final code fence open while streaming`, () => {
    const open = `\`\`\`js\nconst a = 1;`;
    const { rerender, result } = renderHook(useHarness, { initialProps: { networkDone: false, text: `` } });

    rerender({ networkDone: false, text: open });

    expect(result.current.doc).toHaveLength(1);
    expect(result.current.doc[0]).toMatchObject({ closed: false, kind: `code`, lang: `js`, source: `const a = 1;` });

    rerender({ networkDone: true, text: `${open}\n\`\`\`` });

    expect(result.current.doc[0]).toMatchObject({ closed: true, kind: `code`, lang: `js`, source: `const a = 1;` });
  });

  it(`keeps streaming busy until the last code highlight finishes`, () => {
    const text = `\`\`\`js\nconst a = 42;\n\`\`\``;
    const { rerender, result } = renderHook(useHarness, { initialProps: { networkDone: false, text } });

    act(() => {
      result.current.onCodeBusyChange(`top-0`, true);
    });

    expect(result.current.streaming).toBe(true);

    rerender({ networkDone: true, text });

    expect(result.current.streaming).toBe(true);

    act(() => {
      result.current.onCodeBusyChange(`top-0`, false);
    });

    expect(result.current.streaming).toBe(false);
  });

  it(`keeps busier when one code block is still highlighting`, () => {
    const { result } = renderHook(useHarness, { initialProps: { networkDone: true, text: `` } });

    act(() => {
      result.current.onCodeBusyChange(`first`, true);
      result.current.onCodeBusyChange(`second`, true);
      result.current.onCodeBusyChange(`first`, false);
    });

    expect(result.current.streaming).toBe(true);

    act(() => {
      result.current.onCodeBusyChange(`second`, false);
    });

    expect(result.current.streaming).toBe(false);
  });

  it(`keeps completed top pieces stable while streaming appends text`, () => {
    const { rerender, result } = renderHook(useHarness, { initialProps: { networkDone: false, text: `` } });

    rerender({ networkDone: false, text: `first\n\n\`\`\`js\nconst a = 1;\n\`\`\`` });
    const [first] = result.current.doc;

    expect(first).toBeDefined();
    expect(result.current.doc).toHaveLength(2);

    rerender({ networkDone: false, text: `first\n\n\`\`\`js\nconst a = 1;\n\`\`\`\n\nthird` });

    expect(result.current.doc[0]).toBe(first);
    expect(result.current.doc).toHaveLength(3);
  });

  it(`resets the document when streaming text is replaced`, () => {
    const { rerender, result } = renderHook(useHarness, { initialProps: { networkDone: false, text: `alpha` } });

    expect(result.current.doc.length).toBeGreaterThan(0);

    rerender({ networkDone: false, text: `beta` });

    expect(result.current.doc).toHaveLength(1);
    expect(result.current.doc[0]).toMatchObject({ html: expect.stringContaining(`beta`) as unknown, kind: `html` });
  });

  it(`resets the document when streaming text clears`, () => {
    const { rerender, result } = renderHook(useHarness, { initialProps: { networkDone: false, text: `hello world` } });

    expect(result.current.doc.length).toBeGreaterThan(0);

    rerender({ networkDone: false, text: `` });

    expect(result.current.doc).toHaveLength(0);
  });

  it(`renders static completed text`, () => {
    const { result } = renderHook(() => useAiStreamerState({ streaming: false, text: `static answer`, theme: `chat` }));

    expect(result.current.doc).toHaveLength(1);
    expect(result.current.doc[0]).toMatchObject({
      html: expect.stringContaining(`static answer`) as unknown,
      kind: `html`,
    });
  });

  it(`unmounts safely during a stream`, () => {
    const { rerender, result, unmount } = renderHook(useHarness, { initialProps: { networkDone: false, text: `` } });

    rerender({ networkDone: false, text: `word `.repeat(40).trim() });

    expect(result.current.doc.length).toBeGreaterThan(0);
    expect(() => {
      unmount();
    }).not.toThrow();
  });
});
