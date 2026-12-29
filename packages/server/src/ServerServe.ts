/* eslint-disable functional/no-expression-statements */
import type { Runtime, RuntimeData } from "@snappy/server-module";

import { Config } from "@snappy/config";
import { _, HttpConstants } from "@snappy/core";

type ServerServeOptions = {
  development?: Bun.Serve.Development;
  hostname: string;
  plain?: true;
  port: number;
  routes?: Bun.Serve.RoutesWithUpgrade<RuntimeData, string>;
};

type ServerServeRuntime = Pick<Runtime, `fetch` | `websocket`>;

const listen = (runtime: ServerServeRuntime, { plain, ...options }: ServerServeOptions) =>
  Bun.serve<RuntimeData>({
    fetch: runtime.fetch,
    http2: plain !== true,
    maxRequestBodySize: _.mb(HttpConstants.bodyLimitMb),
    tls: plain === true ? undefined : Config.ssl(),
    websocket: runtime.websocket,
    ...options,
  });

export const ServerServe = { listen };
