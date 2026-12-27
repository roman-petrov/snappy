/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-promise-reject */
/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/try-complexity */
import { App as Admin } from "@snappy/admin-server";
import { App } from "@snappy/app-server";
import { Config } from "@snappy/config";
import { _, HttpConstants, MimeType } from "@snappy/core";
import { BunPackage } from "@snappy/do/bundler";
import { Console, Directory } from "@snappy/node";
import { Fastify, Html } from "@snappy/server";
import { SiteSsr, type SsrEntry } from "@snappy/site-server";
import { Settings } from "@snappy/ui-core";
import { watch } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import adminHtml from "../../admin/index.html";
import appHtml from "../../app/index.html";
import siteHtml from "../../site/index.html";

type HeaderWebSocket = new (url: string, options: { headers: Record<string, string> }) => WebSocket;

type HtmlPackage = `admin` | `app`;

type ProxySocketData = {
  headers: Record<string, string>;
  path: string;
  pending: (ArrayBuffer | string)[];
  upstream?: WebSocket;
};

const webSocketWithHeaders = WebSocket as unknown as HeaderWebSocket;
const rebuildDelayMs = 150;

const websocketForwardedHeaders = new Set([
  `connection`,
  `sec-websocket-extensions`,
  `sec-websocket-key`,
  `sec-websocket-version`,
  `upgrade`,
]);

const toPayload = (data: ArrayBuffer | ArrayBufferView | Buffer | string): ArrayBuffer | string => {
  if (typeof data === `string` || data instanceof ArrayBuffer) {
    return data;
  }

  const view = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);

  return Uint8Array.from(view).buffer;
};

const isProxyRequest = (pathname: string) => pathname === `/api` || pathname.startsWith(`/api/`);
const isWebSocketUpgrade = (request: Request) => request.headers.get(`upgrade`)?.toLowerCase() === `websocket`;
const htmlHeaders = { "content-type": `text/html; charset=utf-8` };

const relevantSource = (file: string) => {
  const normalized = file.replaceAll(`\\`, `/`);

  return (
    /^packages\/(?:app-router|browser|core|hooks|intl|legal|metrics|motion|platform|router|site|store|theme|ui|ui-core)\/src\//u.test(
      normalized,
    ) &&
    /\.(?:scss|tsx?)$/u.test(normalized) &&
    !/\.(?:d\.ts|test\.tsx?)$/u.test(normalized)
  );
};

export const ServerDev = async () => {
  const projectRoot = join(import.meta.dirname, `..`, `..`, `..`);
  const packageDir = (name: string) => join(projectRoot, `packages`, name);
  const faviconPath = join(packageDir(`ui`), `src`, `assets`, `favicon.svg`);
  const ssrRoot = join(projectRoot, `.analyze`, `dev`);
  Directory.remove(ssrRoot);
  Directory.ensure(ssrRoot);

  const buildSiteEntry = async (next: number) => {
    const out = join(ssrRoot, `site-server-${next}`);
    const result = await BunPackage.buildSsr(projectRoot, out);
    if (result !== 0) {
      throw new Error(`Failed to build site SSR for development`);
    }

    return { entry: (await import(pathToFileURL(join(out, `entry-server.js`)).href)) as SsrEntry, out };
  };

  let generation = 0;
  const initial = await buildSiteEntry(generation);
  let siteEntry = initial.entry;
  let siteEntryDir = initial.out;
  const apiApp = await Fastify();
  await App({ app: apiApp });
  await Admin({ app: apiApp });
  const apiPort = Number(new URL(await apiApp.listen({ host: HttpConstants.loopback, port: 0 })).port);
  const port = Number(process.env[`SNAPPY_DEV_PORT`] ?? HttpConstants.httpsPort);
  const tls = Config.ssl();
  let rebuildChain = Promise.resolve();

  const rebuildSsr = () => {
    rebuildChain = rebuildChain.then(async () => {
      try {
        const next = await buildSiteEntry(generation + 1);
        const previous = siteEntryDir;
        siteEntry = next.entry;
        siteEntryDir = next.out;
        generation += 1;
        Directory.remove(previous);
      } catch (error: unknown) {
        Console.errorLine(error instanceof Error ? (error.stack ?? error.message) : String(error));
      }

      return undefined;
    });
  };

  let debounce: ReturnType<typeof setTimeout> | undefined;

  const watcher = watch(packageDir(``), { recursive: true }, (_event, file) => {
    if (file === null || !relevantSource(`packages/${file}`)) {
      return;
    }
    if (debounce !== undefined) {
      clearTimeout(debounce);
    }
    debounce = setTimeout(() => {
      rebuildSsr();
    }, rebuildDelayMs);
  });
  watcher.on(`error`, error => {
    Console.errorLine(error instanceof Error ? (error.stack ?? error.message) : String(error));
  });

  const internalPath = (path: string) => `https://localhost:${port}${path}`;

  const fetchInternalHtml = async (path: string) => {
    const response = await fetch(internalPath(path), { tls: { rejectUnauthorized: false } });
    if (!response.ok) {
      throw new Error(`Dev HTML route failed: ${response.status}`);
    }

    return response.text();
  };

  const proxyApi = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    headers.delete(`connection`);
    headers.set(`host`, `${HttpConstants.loopback}:${apiPort}`);
    const hasBody = request.method !== `GET` && request.method !== `HEAD` && request.body !== null;

    const upstream = await fetch(`http://${HttpConstants.loopback}:${apiPort}${url.pathname}${url.search}`, {
      body: hasBody ? request.body : undefined,
      headers,
      method: request.method,
      redirect: `manual`,
    });

    return new Response(upstream.body, {
      headers: new Headers(upstream.headers),
      status: upstream.status,
      statusText: upstream.statusText,
    });
  };

  const upgradeApi = (request: Request, currentServer: Bun.Server<ProxySocketData>) => {
    const url = new URL(request.url);
    const headers = _.fromEntries([...request.headers]);

    return currentServer.upgrade(request, { data: { headers, path: `${url.pathname}${url.search}`, pending: [] } });
  };

  const serveHtml = async (name: HtmlPackage, request: Request) => {
    const raw = await fetchInternalHtml(`/__snappy/${name}`);
    const { locale, theme } = Settings({ headers: request.headers });

    const links = [
      `<link rel="icon" type="image/svg+xml" href="favicon.svg" />`,
      ...(name === `app` ? [`<link rel="manifest" href="manifest.webmanifest" />`] : []),
    ].join(`\n    `);

    const html = Html.prepareIndex(raw, locale, theme).replace(`</head>`, `    ${links}\n  </head>`);

    return new Response(html, { headers: htmlHeaders });
  };

  const serveSite = async (path: string, request: Request) => {
    const entry = siteEntry;
    if (!entry.pages.paths.includes(path)) {
      return new Response(`Not found`, { status: 404 });
    }
    const raw = await fetchInternalHtml(`/__snappy/site`);

    const template = raw.replace(
      `<!-- HTML-HEAD-PLACEHOLDER -->`,
      `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`,
    );

    const { locale, theme } = Settings({ headers: request.headers });

    return new Response(SiteSsr.build(path, locale, theme, template, entry, Html.injectTheme), {
      headers: htmlHeaders,
    });
  };

  Bun.serve<ProxySocketData>({
    development: { allowedHosts: [Config.host, `localhost`, `127.0.0.1`], console: true, hmr: true },
    fetch: async (request, currentServer) => {
      const { pathname } = new URL(request.url);

      if (isProxyRequest(pathname)) {
        if (isWebSocketUpgrade(request)) {
          return upgradeApi(request, currentServer) ? undefined : new Response(`Upgrade failed`, { status: 400 });
        }

        return proxyApi(request);
      }

      try {
        if ([`/admin/favicon.svg`, `/app/favicon.svg`, `/favicon.svg`].includes(pathname)) {
          return new Response(Bun.file(faviconPath), { headers: { "content-type": MimeType.imageSvg } });
        }

        if (pathname === `/app` || pathname.startsWith(`/app/`)) {
          return await serveHtml(`app`, request);
        }

        if (pathname === `/admin` || pathname.startsWith(`/admin/`)) {
          return await serveHtml(`admin`, request);
        }

        return await serveSite(pathname, request);
      } catch (error: unknown) {
        Console.errorLine(error instanceof Error ? (error.stack ?? error.message) : String(error));

        return new Response(error instanceof Error ? error.message : String(error), { status: 500 });
      }
    },
    hostname: `::`,
    port,
    routes: { "/__snappy/admin": adminHtml, "/__snappy/app": appHtml, "/__snappy/site": siteHtml },
    tls,
    websocket: {
      close: ws => {
        ws.data.upstream?.close();
      },
      message: (ws, message) => {
        const payload = toPayload(message);
        if (ws.data.upstream?.readyState === WebSocket.OPEN) {
          ws.data.upstream.send(payload);
        } else {
          ws.data.pending.push(payload);
        }
      },
      open: ws => {
        const headers = _.filterEntries(ws.data.headers, name => !websocketForwardedHeaders.has(name.toLowerCase()));
        headers[`host`] = `${HttpConstants.loopback}:${apiPort}`;
        const upstream = new webSocketWithHeaders(`ws://${HttpConstants.loopback}:${apiPort}${ws.data.path}`, {
          headers,
        });
        upstream.binaryType = `arraybuffer`;
        ws.data.upstream = upstream;
        upstream.addEventListener(`open`, () => {
          for (const message of ws.data.pending.splice(0)) {
            upstream.send(message);
          }
        });
        upstream.addEventListener(`message`, event => {
          if (typeof event.data === `string` || event.data instanceof ArrayBuffer || ArrayBuffer.isView(event.data)) {
            ws.send(toPayload(event.data));
          }
        });
        upstream.addEventListener(`close`, () => {
          ws.close();
        });
        upstream.addEventListener(`error`, () => {
          ws.close();
        });
      },
    },
  });
};
