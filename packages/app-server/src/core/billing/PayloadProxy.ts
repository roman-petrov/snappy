/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-let */
/* eslint-disable unicorn/try-complexity */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-try-statements */
import type { ServerApp } from "@snappy/server-module";

import { AiSse } from "@snappy/ai";
import { _, HttpStatus, Json, MimeType } from "@snappy/core";
import { brotliDecompressSync, gunzipSync, zstdDecompressSync } from "node:zlib";

export type PayloadProxyConfig = {
  gate?: (headers: PayloadProxyHeaders) => PayloadProxyGateResult | Promise<PayloadProxyGateResult>;
  headers?: (outgoing: PayloadProxyHeaders) => PayloadProxyHeaders;
  onPayload: (payload: unknown, path: string, state?: PayloadProxyState) => void;
  prefix: string;
  upstream: string;
};

type PayloadProxyGateResult =
  { allow: false; body: unknown; status: number } | { allow: true; state?: PayloadProxyState };

type PayloadProxyHeaders = Record<string, string | string[] | undefined>;

type PayloadProxyState = Record<string, unknown>;

export const PayloadProxy = async (
  app: ServerApp,
  { gate, headers, onPayload, prefix, upstream }: PayloadProxyConfig,
) => {
  const toHeaders = (record: PayloadProxyHeaders) => {
    const result = new Headers();
    for (const [name, value] of Object.entries(record)) {
      if (_.isString(value)) {
        result.set(name, value);
      } else if (_.isArray(value)) {
        for (const item of value) {
          result.append(name, item);
        }
      }
    }

    return result;
  };

  const decodedBody = (encoding: null | string, raw: Buffer) => {
    if (encoding === null) {
      return raw;
    }
    if (encoding.includes(`zstd`)) {
      return zstdDecompressSync(raw);
    }
    if (encoding.includes(`gzip`)) {
      return gunzipSync(raw);
    }
    if (encoding.includes(`br`)) {
      return brotliDecompressSync(raw);
    }

    return raw;
  };

  const parseSse = async (body: ReadableStream<Uint8Array>, path: string, state?: PayloadProxyState) => {
    try {
      for await (const payload of AiSse.jsonChunks(body)) {
        onPayload(payload, path, state);
      }
    } catch {
      /* Upstream aborted */
    }
  };

  const upstreamError = () => Response.json({ status: `upstreamError` }, { status: HttpStatus.badGateway });

  const forward = (body: BodyInit, response: Response) =>
    new Response(body, { headers: response.headers, status: response.status, statusText: response.statusText });

  app.route([`DELETE`, `GET`, `PATCH`, `POST`, `PUT`], `${prefix}/*`, async request => {
    const incomingHeaders = _.fromEntries([...request.headers]);
    const gated: PayloadProxyGateResult = gate === undefined ? { allow: true } : await gate(incomingHeaders);
    if (!gated.allow) {
      return Response.json(gated.body, { status: gated.status });
    }
    const { state } = gated;
    const outgoingHeaders = toHeaders(headers === undefined ? incomingHeaders : headers(incomingHeaders));
    if (headers === undefined) {
      outgoingHeaders.delete(`host`);
    }

    const url = new URL(request.url);
    const callPath = `${url.pathname}${url.search}`;
    const stripped = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname;
    const target = `${upstream}${stripped === `` ? `/` : stripped}${url.search}`;

    const response = await fetch(target, {
      body: request.method === `GET` || request.method === `HEAD` || request.body === null ? undefined : request.body,
      decompress: false,
      headers: outgoingHeaders,
      method: request.method,
      redirect: `manual`,
    }).catch(() => undefined);
    if (response === undefined) {
      return upstreamError();
    }

    if ((response.headers.get(`content-type`) ?? ``).includes(MimeType.eventStream) && response.body !== null) {
      const [toClient, toParse] = response.body.tee();
      void parseSse(toParse, callPath, state);

      return forward(toClient, response);
    }

    try {
      const raw = Buffer.from(await response.arrayBuffer());
      const json = decodedBody(response.headers.get(`content-encoding`), raw).toString(`utf8`);
      onPayload(Json.parse<unknown>(json), callPath, state);

      return forward(raw, response);
    } catch {
      return upstreamError();
    }
  });
};
