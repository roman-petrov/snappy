/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
import type { ServerApp } from "@snappy/server-module";

import { _, Json, MimeType } from "@snappy/core";

export type InjectOptions = { headers?: Record<string, string>; method?: string; payload?: unknown };

export type InjectResponse = {
  body: string;
  headers: Record<string, string>;
  json: () => unknown;
  rawPayload: Buffer;
  statusCode: number;
};

export const TestRequest =
  (app: ServerApp) =>
  async (path: string, options: InjectOptions = {}): Promise<InjectResponse> => {
    const payloadOf = (payload: unknown): BodyInit | undefined => {
      if (payload === undefined) {
        return undefined;
      }
      if (_.isString(payload) || payload instanceof Uint8Array || payload instanceof ArrayBuffer) {
        return payload as unknown as BodyInit;
      }

      return Json.stringify(payload);
    };

    const requestHeaders = new Headers(options.headers);
    const payload = payloadOf(options.payload);
    if (payload !== undefined && !requestHeaders.has(`content-type`) && !_.isString(options.payload)) {
      requestHeaders.set(`content-type`, MimeType.json);
    }
    const response = await app.handle(
      new Request(new URL(path, `https://localhost`), {
        body: payload,
        headers: requestHeaders,
        method: options.method ?? `GET`,
      }),
      `127.0.0.1`,
    );

    const rawPayload = Buffer.from(await response.arrayBuffer());
    const headers = _.fromEntries([...response.headers]);
    const body = rawPayload.toString(`utf8`);
    const json = () => Json.parse(body);
    const statusCode = response.status;

    return { body, headers, json, rawPayload, statusCode };
  };
