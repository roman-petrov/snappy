/* @vitest-environment node */
import { describe, expect, it, vi } from "vitest";

import { Socket } from "./Socket";

const { reconnect } = Socket;

type FakeSocket = {
  addEventListener: (event: string, listener: (event: Event) => void) => void;
  close: () => void;
  emit: (event: string, payload: Event) => void;
  send: ReturnType<typeof vi.fn>;
};

const sockets: FakeSocket[] = [];

const fakeSocket = (): FakeSocket => {
  const listeners = new Map<string, Set<(event: Event) => void>>();

  const emit = (event: string, payload: Event) => {
    for (const listener of listeners.get(event) ?? []) {
      listener(payload);
    }
  };

  const socket: FakeSocket = {
    addEventListener: (event, listener) => {
      const set = listeners.get(event) ?? new Set();
      set.add(listener);
      listeners.set(event, set);
    },
    close: () => emit(`close`, new Event(`close`)),
    emit,
    send: vi.fn(),
  };
  sockets.push(socket);

  return socket;
};

const fakeWebSocket = vi.fn(fakeSocket);

vi.stubGlobal(`WebSocket`, fakeWebSocket);

describe(`reconnect`, () => {
  it(`schedules another socket after close and stops`, async () => {
    sockets.length = 0;
    vi.useFakeTimers();
    const onSocket = vi.fn(() => undefined);
    const handle = reconnect({ delayMs: 10, onSocket, url: `ws://example.test` });

    expect(sockets).toHaveLength(1);
    expect(onSocket).toHaveBeenCalledTimes(1);

    sockets[0]?.close();
    await vi.advanceTimersByTimeAsync(10);

    expect(sockets).toHaveLength(2);
    expect(onSocket).toHaveBeenCalledTimes(2);

    handle.stop();
    sockets[1]?.close();
    await vi.advanceTimersByTimeAsync(10);

    expect(sockets).toHaveLength(2);
    expect(onSocket).toHaveBeenCalledTimes(2);

    vi.useRealTimers();
  });
});
