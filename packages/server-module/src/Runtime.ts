/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
import type { WebSocketHandler } from "bun";

import type { HttpRequestContext, ServerSocket, WebSocketRoute } from "./Route";
import type { ServerApp } from "./ServerApp";

export type RuntimeData = { context: HttpRequestContext; peer?: SocketPeer; request: Request; route: WebSocketRoute };

type MessageListener = (raw: ArrayBuffer | Buffer | string, isBinary: boolean) => void;

type RuntimeApp = Pick<ServerApp, `handle` | `matchWebSocket`>;

type SocketPeer = {
  emitClose: () => void;
  emitError: () => void;
  emitMessage: (raw: ArrayBuffer | Buffer | string, isBinary: boolean) => void;
  emitOpen: () => void;
  socket: ServerSocket;
};

export const Runtime = ({ handle, matchWebSocket }: RuntimeApp) => {
  const socketPeer = (ws: Bun.ServerWebSocket<RuntimeData>): SocketPeer => {
    const openListeners = new Set<() => void>();
    const closeListeners = new Set<() => void>();
    const errorListeners = new Set<() => void>();
    const messageListeners = new Set<MessageListener>();

    const on = (event: string, listener: ((...args: never[]) => void) | MessageListener) => {
      if (event === `message`) {
        messageListeners.add(listener as MessageListener);

        return;
      }
      if (event === `open`) {
        openListeners.add(listener as () => void);

        return;
      }
      if (event === `close`) {
        closeListeners.add(listener as () => void);

        return;
      }
      errorListeners.add(listener as () => void);
    };

    const close = () => ws.close();
    const send = (data: Buffer | string) => ws.send(data);
    const socket: ServerSocket = { close, on, send };

    const emit = (listeners: ReadonlySet<() => void>) => {
      for (const listener of listeners) {
        listener();
      }
    };

    const emitClose = () => emit(closeListeners);
    const emitError = () => emit(errorListeners);

    const emitMessage = (raw: ArrayBuffer | Buffer | string, isBinary: boolean) => {
      for (const listener of messageListeners) {
        listener(raw, isBinary);
      }
    };

    const emitOpen = () => emit(openListeners);

    return { emitClose, emitError, emitMessage, emitOpen, socket };
  };

  const fetch = async (request: Request, server: Bun.Server<RuntimeData>): Promise<Response | undefined> => {
    const forwarded = request.headers.get(`x-forwarded-for`)?.split(`,`)[0]?.trim();
    const ip = forwarded === undefined || forwarded === `` ? (server.requestIP(request)?.address ?? ``) : forwarded;

    if (request.headers.get(`upgrade`)?.toLowerCase() === `websocket`) {
      const matched = matchWebSocket(new URL(request.url).pathname);
      if (matched !== undefined) {
        const context: HttpRequestContext = { ip, params: matched.params };
        const upgraded = server.upgrade(request, { data: { context, request, route: matched.route } });

        return upgraded ? undefined : new Response(`Upgrade failed`, { status: 400 });
      }
    }

    return handle(request, ip);
  };

  const websocket: WebSocketHandler<RuntimeData> = {
    close: ws => ws.data.peer?.emitClose(),
    error: (_error, ws) => {
      ws.data.peer?.emitError();
      ws.data.peer?.socket.close();
    },
    message: (ws, message) => ws.data.peer?.emitMessage(message, typeof message !== `string`),
    open: ws => {
      const peer = socketPeer(ws);
      ws.data.peer = peer;
      ws.data.route.connect(peer.socket, ws.data.request, ws.data.context);
      peer.emitOpen();
    },
  };

  return { fetch, websocket };
};

export type Runtime = ReturnType<typeof Runtime>;
