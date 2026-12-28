/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-try-statements */
/* eslint-disable init-declarations */
/* eslint-disable unicorn/no-null */
import { _, HttpStatus } from "@snappy/core";

import type { HttpHandler, HttpMethod, HttpRequestContext, HttpRoute, WebSocketRoute } from "./Route";

export type ServerApp = {
  get: (path: string, handler: HttpHandler) => void;
  handle: (request: Request, ip?: string) => Promise<Response>;
  matchWebSocket: (pathname: string) => Match<WebSocketRoute> | undefined;
  post: (path: string, handler: HttpHandler) => void;
  route: (methods: HttpMethod | readonly HttpMethod[], path: string, handler: HttpHandler) => void;
  webSocket: (route: WebSocketRoute) => void;
};

type CompiledRoute<T> = { kind: number; matcher: RegExp; names: string[]; route: T };

type Match<T> = { params: Record<string, string>; route: T };

export const ServerApp = (): ServerApp => {
  const compilePath = (pattern: string) => {
    const names: string[] = [];
    if (pattern === `/`) {
      return { kind: 0, matcher: /^\/$/u, names };
    }
    const segments = pattern.split(`/`).slice(1);
    const hasParameters = segments.some(segment => segment.startsWith(`:`));
    const wildcard = segments.includes(`*`);

    const body = segments
      .map(segment => {
        if (segment === `*`) {
          return `(?:/.*)?`;
        }
        if (segment.startsWith(`:`)) {
          const name = segment.slice(1);
          names.push(name);

          return `/(?<${name}>[^/]+)`;
        }

        return `/${_.escapeRegExp(segment)}`;
      })
      .join(``);

    return { kind: wildcard ? 2 : hasParameters ? 1 : 0, matcher: new RegExp(`^${body}$`, `u`), names };
  };

  const parametersOf = (match: RegExpExecArray, names: readonly string[]) =>
    _.fromEntries(
      names.map(name => {
        const raw = match.groups?.[name] ?? ``;
        try {
          return [name, decodeURIComponent(raw)] as const;
        } catch {
          return [name, raw] as const;
        }
      }),
    );

  const byKindAndLength = <T extends { kind: number; route: { path: string } }>(left: T, right: T) =>
    left.kind - right.kind || right.route.path.length - left.route.path.length;

  const routes: HttpRoute[] = [];
  const webSockets: WebSocketRoute[] = [];
  let compiledHttp: CompiledRoute<HttpRoute>[] | undefined;
  let compiledWebSocket: CompiledRoute<WebSocketRoute>[] | undefined;

  const addRoute = (method: HttpMethod, path: string, handler: HttpHandler) => {
    routes.push({ handler, method, path });
    compiledHttp = undefined;
  };

  const get = (path: string, handler: HttpHandler) => addRoute(`GET`, path, handler);
  const post = (path: string, handler: HttpHandler) => addRoute(`POST`, path, handler);

  const route: ServerApp[`route`] = (methods, path, handler) => {
    for (const method of typeof methods === `string` ? [methods] : methods) {
      addRoute(method, path, handler);
    }
  };

  const compileRoutes = <T extends { path: string }>(items: readonly T[]) =>
    items
      .map(routeItem => {
        const { kind, matcher, names } = compilePath(routeItem.path);

        return { kind, matcher, names, route: routeItem };
      })
      .toSorted(byKindAndLength);

  const matchRoute = <T extends { path: string }>(
    entries: readonly CompiledRoute<T>[],
    pathname: string,
    matches?: (route: T) => boolean,
  ): Match<T> | undefined => {
    for (const entry of entries) {
      if (matches === undefined || matches(entry.route)) {
        const match = entry.matcher.exec(pathname);
        if (match !== null) {
          return { params: parametersOf(match, entry.names), route: entry.route };
        }
      }
    }

    return undefined;
  };

  const httpRoutes = () => {
    compiledHttp ??= compileRoutes(routes);

    return compiledHttp;
  };

  const webSocketRoutes = () => {
    compiledWebSocket ??= compileRoutes(webSockets);

    return compiledWebSocket;
  };

  const matchHttp = (method: string, pathname: string): Match<HttpRoute> | undefined =>
    matchRoute(
      httpRoutes(),
      pathname,
      routeItem => routeItem.method === method || (method === `HEAD` && routeItem.method === `GET`),
    );

  const matchWebSocket: ServerApp[`matchWebSocket`] = pathname => matchRoute(webSocketRoutes(), pathname);

  const handle: ServerApp[`handle`] = async (request, ip = `127.0.0.1`) => {
    const { pathname } = new URL(request.url);
    const matched = matchHttp(request.method, pathname);
    if (matched === undefined) {
      return new Response(null, { status: HttpStatus.notFound });
    }
    const context: HttpRequestContext = { ip, params: matched.params };
    const response = await matched.route.handler(request, context);
    if (request.method === `HEAD`) {
      return new Response(null, {
        headers: response.headers,
        status: response.status,
        statusText: response.statusText,
      });
    }

    return response;
  };

  const webSocket = (routeItem: WebSocketRoute) => {
    webSockets.push(routeItem);
    compiledWebSocket = undefined;
  };

  return { get, handle, matchWebSocket, post, route, webSocket };
};
