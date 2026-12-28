import type { MimeType } from "@snappy/core";
import type { Locale } from "@snappy/intl";

export type FileRoute = { name: string; path: string; root: string };

export type HttpHandler = (request: Request, context: HttpRequestContext) => Promise<Response> | Response;

export type HttpMethod = `DELETE` | `GET` | `HEAD` | `PATCH` | `POST` | `PUT`;

export type HttpRequestContext = { ip: string; params: Record<string, string> };

export type HttpRoute = { handler: HttpHandler; method: HttpMethod; path: string };

export type LocaleTextRoute = { path: string; text: (locale: Locale) => string; type: MimeType };

export type RoutesInput = {
  files?: FileRoute[];
  localeTexts?: LocaleTextRoute[];
  streams?: StreamRoute[];
  texts?: TextRoute[];
};

export type ServerSocket = {
  close: () => void;
  on: {
    (event: `close` | `error` | `open`, listener: () => void): void;
    (event: `message`, listener: (raw: ArrayBuffer | Buffer | string, isBinary: boolean) => void): void;
  };
  send: (data: Buffer | string) => void;
};

export type StreamRoute = { disposition?: string; file: string; path: string; type: MimeType };

export type TextRoute = { path: string; text: string; type: MimeType };

export type WebSocketRoute = {
  connect: (socket: ServerSocket, request: Request, context: HttpRequestContext) => void;
  path: string;
};
