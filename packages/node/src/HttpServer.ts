/* eslint-disable init-declarations */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/immutable-data */
import { _, HttpConstants, HttpStatus, MimeType } from "@snappy/core";
import { brotliCompressSync, gzipSync, zstdCompressSync } from "node:zlib";

export type HttpServerBody = (Buffer | string)[] | Buffer | string;

export type HttpServerReply = {
  body: unknown;
  contentType?: MimeType;
  encoding?: `br` | `gzip` | `zstd`;
  headers?: Record<string, string>;
  status?: number;
};

export const HttpServer = () => {
  type Handler = (request: Request) => Response;

  type RequestRecord = { headers: Record<string, string> & { cookie?: string }; method: string; url: string };

  const chunkSize = 16_384;
  const parts = (body: HttpServerBody): (Buffer | string)[] => (_.isArray(body) ? body : [body]);

  const isRawBody = (body: unknown): body is HttpServerBody =>
    _.isString(body) ||
    Buffer.isBuffer(body) ||
    (_.isArray(body) && body.every(part => _.isString(part) || Buffer.isBuffer(part)));

  const compress = (kind: NonNullable<HttpServerReply[`encoding`]>, bytes: Buffer) => {
    if (kind === `gzip`) {
      return gzipSync(bytes);
    }
    if (kind === `zstd`) {
      return zstdCompressSync(bytes);
    }

    return brotliCompressSync(bytes);
  };

  const bodyParts = (body: unknown): (Buffer | string)[] => {
    const raw = isRawBody(body);

    return raw ? parts(body) : [JSON.stringify(body)];
  };

  const bodyChunks = (body: unknown, encoding?: HttpServerReply[`encoding`]): (Buffer | string)[] => {
    const list = bodyParts(body);
    if (encoding === undefined) {
      return list;
    }

    const bytes = compress(encoding, Buffer.concat(list.map(part => Buffer.from(part))));

    return _.gen(Math.ceil(bytes.length / chunkSize), index =>
      bytes.subarray(index * chunkSize, (index + 1) * chunkSize),
    );
  };

  const stream = (chunks: (Buffer | string)[]) => {
    let index = 0;

    return new ReadableStream<Uint8Array>({
      pull: controller => {
        const chunk = chunks[index];
        index += 1;
        if (chunk === undefined) {
          controller.close();

          return;
        }
        controller.enqueue(_.isString(chunk) ? Buffer.from(chunk) : chunk);
      },
    });
  };

  const requests: RequestRecord[] = [];
  let server: ReturnType<typeof Bun.serve> | undefined;
  let handler: Handler | undefined;

  const start = () => {
    server = Bun.serve({
      fetch: request => {
        requests.push({
          headers: Object.fromEntries(request.headers),
          method: request.method,
          url: new URL(request.url).pathname,
        });

        return handler?.(request) ?? new Response(`not found`, { status: HttpStatus.notFound });
      },
      hostname: HttpConstants.loopback,
      port: 0,
    });

    const { port } = server;
    if (port === undefined) {
      throw new Error(`http server failed to bind`);
    }

    return { port, url: `http://${HttpConstants.loopback}:${port}` };
  };

  const stop = async () => {
    const running = server;
    server = undefined;
    handler = undefined;
    await running?.stop(true);
  };

  const on = (fn: Handler) => {
    handler = fn;
  };

  const respond =
    ({ body, contentType, encoding, headers = {}, status = HttpStatus.ok }: HttpServerReply) =>
    () => {
      const raw = isRawBody(body);
      const chunks = bodyChunks(body, encoding);
      const type = contentType ?? (raw ? undefined : MimeType.json);

      return new Response(stream(chunks), {
        headers: {
          ...(type !== undefined && { "content-type": type }),
          ...(encoding !== undefined && { "content-encoding": encoding }),
          ...headers,
        },
        status,
      });
    };

  const sse = (lines: string[], headers: Record<string, string> = {}) =>
    respond({ body: lines.join(`\n`), contentType: MimeType.eventStream, headers });

  const abort = () => () => {
    let sent = false;

    return new Response(
      new ReadableStream<Uint8Array>({
        pull: controller => {
          if (sent) {
            return;
          }
          sent = true;
          controller.enqueue(Buffer.from(`{"partial":`));
          setTimeout(() => {
            controller.error();
          }, 0);
        },
      }),
      { headers: { "content-type": MimeType.json }, status: HttpStatus.ok },
    );
  };

  const lastRequest = () => requests.at(-1);

  return { abort, lastRequest, on, respond, sse, start, stop };
};

export type HttpServer = ReturnType<typeof HttpServer>;
