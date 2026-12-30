/* @vitest-environment jsdom */
import { act, fireEvent, render, waitFor, within } from "@testing-library/react";
import { createElement, type ReactElement, useState } from "react";
import { describe, expect, it, vi } from "vitest";

import type { ComposerProps } from "./Composer";

const speech = vi.hoisted(() => ({
  error: undefined as string | undefined,
  listening: false,
  onText: undefined as ((text: string) => void) | undefined,
  speechSupported: true,
  start: vi.fn((options: { onText: (text: string) => void }) => {
    speech.listening = true;
    speech.onText = options.onText;

    return true;
  }),
  stop: vi.fn(async () => {
    await Promise.resolve();
    speech.listening = false;
  }),
}));

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));
const uiModule = await import(`@snappy/ui`);
await vi.doMock(`@snappy/ui`, () => ({
  ...uiModule,
  Language: { locale: () => `ru` },
  useSpeechRecognition: () => speech,
}));

const { Composer } = await import(`./Composer`);

const Harness = ({
  draft: initial = ``,
  ...props
}: Partial<ComposerProps> & { draft?: string; onSend: ComposerProps[`onSend`] }) => {
  const [draft, setDraft] = useState(initial);

  return <Composer draft={draft} onDraftChange={setDraft} {...props} />;
};

const renderComposer = (ui: ReactElement) => render(ui);

const resetSpeech = () => {
  speech.error = undefined;
  speech.listening = false;
  speech.onText = undefined;
  speech.speechSupported = true;
  speech.start.mockClear();
  speech.stop.mockClear();
};

const sendResult =
  (ok: boolean): ComposerProps[`onSend`] =>
  async () => {
    await Promise.resolve();

    return ok;
  };

describe(`Composer`, () => {
  it(`explains an empty submit and clears the notice on edit`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness onSend={onSend} />);
    const field = within(container).getByRole(`textbox`);
    fireEvent.keyDown(field, { key: `Enter` });
    expect(within(container).getByRole(`alert`).textContent).not.toBe(``);
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.change(field, { target: { value: `Hello` } });
    expect(within(container).queryByRole(`alert`)).toBeNull();
  });

  it(`sends attachments without text`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness onSend={onSend} />);
    const file = new File([`hello`], `note.txt`, { type: `text/plain` });
    const input = container.querySelector(`input[type="file"]`);
    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`file input`);
    }

    fireEvent.change(input, { target: { files: [file] } });
    expect(within(container).getByRole(`button`, { name: `Отправить задачу` })).toHaveProperty(`disabled`, true);
    await waitFor(() => {
      within(container).getByText(`note.txt`);
    });
    fireEvent.click(within(container).getByRole(`button`, { name: `Отправить задачу` }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    expect(onSend.mock.calls[0]?.[0].attachments[0]?.name).toBe(`note.txt`);
    expect(onSend.mock.calls[0]?.[0].attachments[0]?.text).toBe(`hello`);
  });

  it(`keeps the draft and attachments when send fails`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(false));
    const { container } = renderComposer(<Harness draft="Черновик" onSend={onSend} />);
    const file = new File([`keep`], `keep.txt`, { type: `text/plain` });
    const input = container.querySelector(`input[type="file"]`);
    if (!(input instanceof HTMLInputElement)) {
      throw new Error(`file input`);
    }
    fireEvent.change(input, { target: { files: [file] } });
    await waitFor(() => {
      within(container).getByText(`keep.txt`);
    });

    fireEvent.click(within(container).getByRole(`button`, { name: `Отправить задачу` }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    within(container).getByDisplayValue(`Черновик`);
    within(container).getByText(`keep.txt`);
    expect(within(container).getByRole(`alert`).textContent).toBe(`Не удалось отправить`);
  });

  it(`does not send on Shift+Enter or IME composition`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness draft="Текст" onSend={onSend} />);
    const field = within(container).getByLabelText(`Задача для Snappy`);

    fireEvent.keyDown(field, { key: `Enter`, shiftKey: true });
    fireEvent.compositionStart(field);
    fireEvent.keyDown(field, { key: `Enter` });
    fireEvent.compositionEnd(field);

    expect(onSend).toHaveBeenCalledTimes(0);
  });

  it(`sends on Enter and returns focus to the field`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness draft="Текст" onSend={onSend} />);
    const field = within(container).getByLabelText(`Задача для Snappy`);

    fireEvent.keyDown(field, { key: `Enter` });

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    expect(document.activeElement).toBe(field);
  });

  it(`allows a clarification while work can be stopped`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const onStop = vi.fn();
    const { container } = renderComposer(<Harness busy canStop draft="Уточнение" onSend={onSend} onStop={onStop} />);

    fireEvent.click(within(container).getByRole(`button`, { name: `Уточнить` }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    within(container).getByRole(`button`, { name: `Остановить задачу` });
  });

  it(`sends one clarification while canStop and blocks repeats until onSend finishes`, async () => {
    resetSpeech();
    let finish: ((ok: boolean) => void) | undefined;

    const onSend = vi.fn(
      async () =>
        new Promise<boolean>(resolve => {
          finish = resolve;
        }),
    );

    const onStop = vi.fn();
    const { container } = renderComposer(<Harness busy canStop draft="Уточнение" onSend={onSend} onStop={onStop} />);
    const field = within(container).getByLabelText(`Задача для Snappy`);
    const clarify = within(container).getByRole(`button`, { name: `Уточнить` });
    const stop = within(container).getByRole(`button`, { name: `Остановить задачу` });

    fireEvent.keyDown(field, { key: `Enter` });
    fireEvent.keyDown(field, { key: `Enter` });
    fireEvent.click(clarify);

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });

    expect(clarify).toHaveProperty(`disabled`, true);
    expect(stop).toHaveProperty(`disabled`, false);

    fireEvent.keyDown(field, { key: `Enter` });
    fireEvent.click(clarify);
    fireEvent.click(stop);

    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onStop).toHaveBeenCalledTimes(1);

    finish?.(true);
    await waitFor(() => {
      expect(clarify).toHaveProperty(`disabled`, false);
    });
  });

  it(`blocks send while a request is in flight`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness busy canStop={false} draft="Текст" onSend={onSend} />);
    const send = within(container).getByRole(`button`, { name: `Отправить задачу` });

    expect(send).toHaveProperty(`disabled`, true);
    within(container).getByText(`Идёт отправка`);
  });

  it(`does not confirm a dangerous action from the composer`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));

    const { container } = renderComposer(
      <Harness canStop draft="подтверждаю" onSend={onSend} onStop={() => undefined} />,
    );

    fireEvent.click(within(container).getByRole(`button`, { name: `Уточнить` }));

    expect(onSend).toHaveBeenCalledTimes(0);
    expect(within(container).getByRole(`alert`).textContent).toBe(`Подтвердите ответ в карточке вопроса`);
  });

  it(`does not confirm a spoken command and points to the question card`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness canStop draft="" onSend={onSend} onStop={() => undefined} />);

    fireEvent.click(within(container).getByRole(`button`, { name: `Голосовой ввод` }));
    act(() => {
      speech.onText?.(`подтверждаю`);
    });
    fireEvent.click(within(container).getByRole(`button`, { name: `Остановить голосовой ввод` }));

    await waitFor(() => {
      expect(within(container).getByRole(`alert`).textContent).toBe(`Подтвердите ответ в карточке вопроса`);
    });
    expect(onSend).toHaveBeenCalledTimes(0);
  });

  it(`does not send a typed stop command to the model`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const onStop = vi.fn();
    const { container } = renderComposer(<Harness canStop draft="стоп" onSend={onSend} onStop={onStop} />);

    fireEvent.click(within(container).getByRole(`button`, { name: `Уточнить` }));

    expect(onStop).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledTimes(0);
  });

  it(`finishes dictation with Enter without submitting the draft`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness draft="draft" onSend={onSend} />);
    const ui = within(container);
    fireEvent.click(ui.getByRole(`button`, { name: `Голосовой ввод` }));
    act(() => speech.onText?.(`hello`));
    expect(ui.getByRole(`timer`).textContent).toBe(`00:00`);
    fireEvent.keyDown(ui.getByRole(`textbox`), { key: `Enter` });
    await waitFor(() => {
      expect(speech.stop).toHaveBeenCalledTimes(1);
    });
    expect(onSend).not.toHaveBeenCalled();
  });

  it(`cancels recording with Escape and restores the draft`, async () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container, rerender } = renderComposer(<Harness draft="Черновик" onSend={onSend} />);
    fireEvent.click(within(container).getByRole(`button`, { name: `Голосовой ввод` }));
    act(() => {
      speech.onText?.(`лишнее`);
    });
    rerender(<Harness draft="Черновик" onSend={onSend} />);
    const field = within(container).getByLabelText(`Задача для Snappy`);

    fireEvent.keyDown(field, { key: `Escape` });

    await waitFor(() => {
      expect(speech.stop).toHaveBeenCalledTimes(1);
    });
    within(container).getByDisplayValue(`Черновик`);
    expect(onSend).toHaveBeenCalledTimes(0);
  });

  it(`explains why sending is blocked and opens supplied settings`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));

    const { container } = renderComposer(
      <Harness
        controls={<span>Автономия и модель</span>}
        disabled
        extra={<span>Проект Альфа</span>}
        modelsPanel={{ models: { chat: `gpt` } }}
        onSend={onSend}
      />,
    );

    expect(within(container).getByText(`Сейчас нельзя отправить`)).toBeDefined();
    expect(within(container).getByText(`Проект Альфа`)).toBeDefined();
    expect(within(container).queryByText(`Автономия и модель`)).toBeNull();
    fireEvent.click(within(container).getByRole(`button`, { name: `Открыть настройки` }));
    expect(within(container).getByText(`Автономия и модель`)).toBeDefined();
    expect(within(container).getByRole(`button`, { name: `Модели` })).toBeDefined();
  });

  it(`keeps a reopened models panel visible after the old exit timer expires`, () => {
    resetSpeech();
    const { container, unmount } = renderComposer(
      <Harness modelsPanel={{ models: { chat: `gpt` } }} onSend={vi.fn(sendResult(true))} />,
    );

    const ui = within(container);
    fireEvent.click(ui.getByRole(`button`, { name: `Открыть настройки` }));
    const trigger = ui.getByRole(`button`, { name: `Модели` });
    vi.useFakeTimers();
    try {
      fireEvent.click(trigger);
      fireEvent.click(trigger);
      fireEvent.click(trigger);
      act(() => {
        vi.runOnlyPendingTimers();
      });
      expect(trigger.getAttribute(`aria-expanded`)).toBe(`true`);
    } finally {
      unmount();
      vi.useRealTimers();
    }
  });

  it(`does not steal focus when autofocus is off`, () => {
    resetSpeech();

    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness autoFocus={false} onSend={onSend} />);
    const field = within(container).getByLabelText(`Задача для Snappy`);

    expect(document.activeElement).not.toBe(field);
  });

  it(`keeps a short placeholder on the empty field`, () => {
    resetSpeech();
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness onSend={onSend} />);
    expect(within(container).getByLabelText(`Задача для Snappy`)).toHaveProperty(`placeholder`, `Опишите задачу…`);
  });

  it(`does not steal focus from search when autofocus turns back on`, () => {
    resetSpeech();

    const onSend = vi.fn(sendResult(true));
    const search = document.createElement(`input`);
    search.setAttribute(`aria-label`, `Поиск`);
    document.body.append(search);
    const view = renderComposer(<Harness autoFocus={false} onSend={onSend} />);

    search.focus();
    view.rerender(createElement(Harness, { autoFocus: true, onSend }));

    expect(document.activeElement).toBe(search);
    search.remove();
  });

  it(`shows the parent block reason without a second send error`, async () => {
    resetSpeech();

    const onSend = vi.fn(sendResult(false));
    const { container } = renderComposer(<Harness draft="Почини тест" hint="Выберите проект" onSend={onSend} />);

    expect(within(container).getByText(`Выберите проект`)).toBeDefined();

    fireEvent.click(within(container).getByRole(`button`, { name: `Отправить задачу` }));

    await waitFor(() => {
      expect(onSend).toHaveBeenCalledTimes(1);
    });
    expect(within(container).queryByText(`Не удалось отправить`)).toBeNull();
    expect(within(container).getByText(`Выберите проект`)).toBeDefined();
    expect(within(container).getByDisplayValue(`Почини тест`)).toBeDefined();
  });

  it(`shows a microphone error next to the composer`, () => {
    resetSpeech();
    speech.speechSupported = false;
    const onSend = vi.fn(sendResult(true));
    const { container } = renderComposer(<Harness onSend={onSend} />);

    fireEvent.click(within(container).getByRole(`button`, { name: `Голосовой ввод` }));

    expect(within(container).getByRole(`alert`).textContent).toBe(`Голосовой ввод недоступен в этом браузере`);
  });
});
