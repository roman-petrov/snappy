/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable init-declarations */
/* eslint-disable no-empty-function */
/* eslint-disable unicorn/no-null */
import type { ServerApp, ServerSocket } from "@snappy/server-module";

import { _, HttpStatus } from "@snappy/core";
import { Duplex } from "node:stream";

import { type TunnelFetchInit, TunnelHttp } from "./TunnelHttp";
import { TunnelSocket } from "./TunnelSocket";

export type TunnelHubConfig = {
  key: string;
  onAuthFailed?: () => void;
  onOffline?: () => void;
  onReady?: (info: { port: number; replaced: boolean }) => void;
};

type Session = { defaultPort: number; tunnel: TunnelSocket };

export const TunnelHub = ({ key, onAuthFailed, onOffline, onReady }: TunnelHubConfig) => {
  let session: Session | undefined;
  let nextId = 1;
  const streams = new Map<number, Duplex>();

  const dropSession = (tunnel: TunnelSocket) => {
    if (session?.tunnel !== tunnel) {
      return;
    }
    session = undefined;
    for (const [, stream] of streams) {
      stream.destroy();
    }
    streams.clear();
    onOffline?.();
  };

  const accept = (socket: ServerSocket) => {
    let authenticated = false;

    const tunnel = TunnelSocket(socket, {
      onClose: () => dropSession(tunnel),
      onControl: message => {
        if (!authenticated) {
          if (message.type !== `auth` || message.key !== key) {
            onAuthFailed?.();
            tunnel.close();

            return;
          }
          authenticated = true;

          return;
        }
        if (message.type === `close`) {
          const stream = streams.get(message.id);
          if (stream === undefined) {
            return;
          }
          streams.delete(message.id);
          stream.push(null);
          stream.destroy();

          return;
        }
        if (message.type === `ready`) {
          const previous = session;
          const replaced = previous !== undefined && previous.tunnel !== tunnel;
          session = { defaultPort: message.port, tunnel };
          if (replaced) {
            for (const [, stream] of streams) {
              stream.destroy();
            }
            streams.clear();
            previous.tunnel.close();
          }
          onReady?.({ port: message.port, replaced });
        }
      },
      onData: (id, chunk) => streams.get(id)?.push(chunk),
    });
  };

  const connect = () => {
    const active = session;
    if (active === undefined) {
      throw new Error(`tunnel client offline`);
    }
    const id = nextId;
    nextId += 1;

    const stream = new Duplex({
      read() {},
      write(chunk: Buffer | string, _encoding, callback) {
        if (session?.tunnel !== active.tunnel) {
          callback(new Error(`tunnel client offline`));

          return;
        }
        active.tunnel.sendData(id, Buffer.from(chunk));
        callback();
      },
    });
    stream.on(`close`, () => {
      if (!streams.has(id)) {
        return;
      }
      streams.delete(id);
      if (session?.tunnel === active.tunnel) {
        active.tunnel.sendControl({ id, type: `close` });
      }
    });
    streams.set(id, stream);
    active.tunnel.sendControl({ id, port: active.defaultPort, type: `open` });

    return stream;
  };

  const fetch = async (path: string, init: TunnelFetchInit = {}) => TunnelHttp.fetch(connect, path, init);

  const proxy = async (path: string, init: TunnelFetchInit = {}): Promise<Response> => {
    const response = await _.attemptAsync(async () => fetch(path, init));

    return response ?? new Response(null, { status: HttpStatus.badGateway });
  };

  const online = () => session !== undefined;

  const register = (app: ServerApp, path: string) => {
    app.webSocket({ connect: accept, path });

    return { online, proxy };
  };

  return { online, proxy, register };
};

export type TunnelHub = ReturnType<typeof TunnelHub>;
