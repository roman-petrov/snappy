/* eslint-disable functional/no-expression-statements */
/* eslint-disable unicorn/no-null */
import { _, HttpStatus } from "@snappy/core";
import { HttpLog } from "@snappy/log";
import { Runtime, type RuntimeData, type ServerApp } from "@snappy/server-module";

import { SecurityHeaders } from "./SecurityHeaders";
import { TrustedHost } from "./TrustedHost";

export type ServerRuntimeConfig = {
  allowLocalhost?: boolean;
  host?: string;
  production?: boolean;
  securityHeaders?: boolean;
};

export const ServerRuntime = (
  app: ServerApp,
  { allowLocalhost = false, host, production = false, securityHeaders = false }: ServerRuntimeConfig = {},
) => {
  const runtime = Runtime(app);
  const { websocket } = runtime;

  const fetch = async (request: Request, server: Bun.Server<RuntimeData>): Promise<Response | undefined> => {
    const started = _.now();
    const path = new URL(request.url).pathname;
    if (host !== undefined && !TrustedHost.allows(host, request, allowLocalhost)) {
      return new Response(null, { status: HttpStatus.forbidden });
    }
    const response = await runtime.fetch(request, server).catch((error: unknown) => {
      HttpLog.error(
        { error: error instanceof Error ? error.message : String(error), method: request.method, path },
        `http.error`,
      );

      return new Response(`Internal Server Error`, { status: HttpStatus.internalServerError });
    });
    if (response === undefined) {
      return undefined;
    }
    const finalResponse = securityHeaders ? SecurityHeaders.apply(response, production) : response;
    HttpLog.info(
      { durationMs: _.round(_.now() - started, 1), method: request.method, path, status: finalResponse.status },
      `http.request`,
    );

    return finalResponse;
  };

  return { fetch, websocket };
};

export type ServerRuntime = ReturnType<typeof ServerRuntime>;
