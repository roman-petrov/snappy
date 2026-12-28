/* eslint-disable functional/no-expression-statements */
/* eslint-disable unicorn/no-null */
import { HttpStatus } from "@snappy/core";
import { File } from "@snappy/node";
import {
  type HtmlCache,
  HtmlResponse,
  type PrepareIndex,
  type ServerApp,
  type ServeSpa,
  type ServeSpaConfig,
} from "@snappy/server-module";
import { join } from "node:path";

import { Static } from "./Static";

export type SpaConfig = {
  app: ServerApp;
  distDir?: string;
  favicon?: (request: Request) => Promise<Response> | Response;
  htmlCache?: HtmlCache;
  loadHtml?: (config: ServeSpaConfig) => Promise<string | undefined> | string | undefined;
  prepareIndex: PrepareIndex;
};

export const Spa =
  ({ app, distDir, favicon: faviconOf, htmlCache, loadHtml: loadOf, prepareIndex }: SpaConfig): ServeSpa =>
  ({ cacheKeyPrefix, distName, prefix }: ServeSpaConfig) => {
    const spaRoot = join(distDir ?? ``, distName);

    const loadHtml =
      loadOf ??
      (() => {
        const path = join(spaRoot, `index.html`);

        return File.exists(path) ? File.read(path) : undefined;
      });

    const favicon = faviconOf ?? (async (request: Request) => Static.serveFile(request, spaRoot, `favicon.svg`));

    app.get(`${prefix}/favicon.svg`, favicon);

    const serveShell = async (request: Request) => {
      const raw = await loadHtml({ cacheKeyPrefix, distName, prefix });
      if (raw === undefined) {
        return new Response(null, { status: HttpStatus.notFound });
      }

      return HtmlResponse({
        cache: htmlCache,
        key: cacheKeyPrefix,
        load: (locale, theme) => prepareIndex(raw, locale, theme),
      })(request);
    };

    app.get(prefix, () => new Response(null, { headers: { location: `${prefix}/` }, status: 302 }));
    app.get(`${prefix}/`, serveShell);
    app.get(`${prefix}/*`, serveShell);
  };
