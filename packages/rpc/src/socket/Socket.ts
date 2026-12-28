/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable init-declarations */
import { _, Timer } from "@snappy/core";

import type { SocketRaw } from "./SocketRaw";

import { Browser } from "./Browser";

export type SocketReconnectConfig = {
  delayMs?: number;
  onSocket: (socket: SocketRaw) => (() => void) | undefined;
  url: string;
};

const reconnect = ({ delayMs = 2 * _.second, onSocket, url }: SocketReconnectConfig) => {
  let stopped = false;
  let cancel: (() => void) | undefined;
  let detach: (() => void) | undefined;
  let current: SocketRaw | undefined;

  const attach = () => {
    const native = new WebSocket(url);
    native.binaryType = `arraybuffer`;
    const socket = Browser.wrap(native);
    current = socket;
    let cleaned = false;

    const cleanup = () => {
      if (cleaned) {
        return;
      }
      cleaned = true;
      detach?.();
      detach = undefined;
    };

    const schedule = () => {
      cleanup();
      current = undefined;
      if (stopped) {
        return;
      }
      cancel?.();
      cancel = Timer.timeout(() => {
        if (!stopped) {
          attach();
        }
      }, delayMs);
    };

    socket.on(`close`, schedule);
    socket.on(`error`, () => socket.close());
    detach = onSocket(socket);
  };

  const stop = () => {
    stopped = true;
    cancel?.();
    cancel = undefined;
    detach?.();
    detach = undefined;
    current?.close();
    current = undefined;
  };

  attach();

  return { stop };
};

export type SocketReconnect = ReturnType<typeof reconnect>;

export const Socket = { reconnect };
