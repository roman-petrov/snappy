/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable unicorn/no-null */
import type { ServerApp, ServerSocket } from "@snappy/server-module";

import { HttpStatus, MimeType, Timer } from "@snappy/core";
import { Console } from "@snappy/node";
import { watch } from "node:fs";
import { join } from "node:path";

type DevHmrConfig = { app: ServerApp; render: (id: string) => Promise<string>; root: string };

export const DevHmr = ({ app, render, root }: DevHmrConfig) => {
  const reloadDelayMs = 120;
  const sockets = new Set<ServerSocket>();
  let cancelReload: (() => void) | undefined;

  const reload = () => {
    for (const socket of sockets) {
      socket.send(`reload`);
    }
  };

  const scheduleReload = () => {
    cancelReload?.();
    cancelReload = Timer.timeout(reload, reloadDelayMs);
  };

  app.webSocket({
    connect: socket => {
      sockets.add(socket);
      const remove = () => {
        sockets.delete(socket);
      };
      socket.on(`close`, remove);
      socket.on(`error`, remove);
    },
    path: `/__mcp-apps/hmr`,
  });

  app.get(`/__mcp-apps/html/:id`, async (_request, context) => {
    const id = context.params[`id`];
    if (id === undefined) {
      return new Response(null, { status: HttpStatus.notFound });
    }

    return new Response(await render(id), { headers: { "content-type": MimeType.textHtml } });
  });

  const watcher = watch(join(root, `packages`, `mcp-apps`, `src`), { recursive: true }, (_event, file) => {
    if (file === null) {
      return;
    }
    const normalized = file.replaceAll(`\\`, `/`);
    if (/^(?:client|widgets)\//u.test(normalized) && /\.(?:html|scss|tsx?)$/u.test(normalized)) {
      scheduleReload();
    }
  });
  watcher.on(`error`, error => {
    Console.errorLine(error instanceof Error ? error.message : String(error));
  });

  const stop = () => {
    watcher.close();
    cancelReload?.();
    for (const socket of sockets) {
      socket.close();
    }
    sockets.clear();
  };

  return { stop };
};
