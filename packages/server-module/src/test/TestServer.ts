/* eslint-disable functional/no-expression-statements */
import { HttpConstants } from "@snappy/core";

import type { ServerApp } from "../ServerApp";

import { Runtime, type RuntimeData } from "../Runtime";

export const TestServer = (app: ServerApp) => {
  const runtime = Runtime(app);

  const server = Bun.serve<RuntimeData>({
    fetch: runtime.fetch,
    hostname: HttpConstants.loopback,
    port: 0,
    websocket: runtime.websocket,
  });

  const close = async () => {
    await server.stop(true);
  };

  return { close, port: server.port ?? 0 };
};

export type TestServer = ReturnType<typeof TestServer>;
