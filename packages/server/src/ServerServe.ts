/* eslint-disable functional/no-expression-statements */
import type { Runtime, RuntimeData } from "@snappy/server-module";

import { Config } from "@snappy/config";
import { _, HttpConstants } from "@snappy/core";

type ServerServeOptions = {
  development?: Bun.Serve.Development;
  hostname: string;
  port: number;
  routes?: Bun.Serve.RoutesWithUpgrade<RuntimeData, string>;
};

type ServerServeRuntime = Pick<Runtime, `fetch` | `websocket`>;

const listen = (runtime: ServerServeRuntime, options: ServerServeOptions) =>
  Bun.serve<RuntimeData>({
    fetch: runtime.fetch,
    http2: true,
    maxRequestBodySize: _.mb(HttpConstants.bodyLimitMb),
    tls: Config.ssl(),
    websocket: runtime.websocket,
    ...options,
  });

export const ServerServe = { listen };
