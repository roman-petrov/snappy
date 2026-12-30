/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-promise-reject */
/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/try-complexity */
import { App as Admin } from "@snappy/admin-server";
import { App, MountAppManifest } from "@snappy/app-server";
import { Config } from "@snappy/config";
import { HttpConstants, MimeType, Timer } from "@snappy/core";
import { BunPackage } from "@snappy/do/bundler";
import { Console, Directory } from "@snappy/node";
import { ServerPlugins } from "@snappy/plugins/server";
import { Html, Modules, ServerRuntime, ServerServe, Spa, Static, TrustedHost } from "@snappy/server";
import { ServerApp } from "@snappy/server-module";
import { MountSeo, Ssr, type SsrEntry } from "@snappy/site-server";
import { watch } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import adminHtml from "../../admin/index.html";
import appHtml from "../../app/index.html";
import siteHtml from "../../site/index.html";

const rebuildDelayMs = 150;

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
  const app = ServerApp();
  await App({ app, plugins: ServerPlugins });
  await Admin({ app });
  const port = Number(process.env[`SNAPPY_DEV_PORT`] ?? HttpConstants.httpsPort);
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

  let cancelRebuild: (() => void) | undefined;

  const watcher = watch(packageDir(``), { recursive: true }, (_event, file) => {
    if (file === null || !relevantSource(`packages/${file}`)) {
      return;
    }
    cancelRebuild?.();
    cancelRebuild = Timer.timeout(rebuildSsr, rebuildDelayMs);
  });
  watcher.on(`error`, error => {
    Console.errorLine(error instanceof Error ? (error.stack ?? error.message) : String(error));
  });

  const fetchInternalHtml = async (path: string) => {
    const response = await fetch(`https://localhost:${port}${path}`, { tls: { rejectUnauthorized: false } });
    if (!response.ok) {
      throw new Error(`Dev HTML route failed: ${response.status}`);
    }

    return response.text();
  };

  const favicon = () => new Response(Bun.file(faviconPath), { headers: { "content-type": MimeType.imageSvg } });

  const serveSpa = Spa({
    app,
    favicon,
    loadHtml: async ({ distName }) => {
      const raw = await fetchInternalHtml(`/__snappy/${distName}`);

      return Html.injectLinks(raw, distName === `admin` ? `admin` : `app`);
    },
    prepareIndex: Html.prepareIndex,
  });
  serveSpa({ cacheKeyPrefix: `dev:app`, distName: `app`, prefix: `/app` });
  serveSpa({ cacheKeyPrefix: `dev:admin`, distName: `admin`, prefix: `/admin` });
  app.get(`/favicon.svg`, favicon);
  const siteAssets = join(packageDir(`site`), `src`, `assets`);
  app.get(`/assets/*`, async request => {
    const { pathname } = new URL(request.url);

    return Static.serveFile(request, siteAssets, pathname.slice(`/assets/`.length));
  });
  Modules.register(app, { localeTexts: [MountAppManifest()], texts: MountSeo(initial.entry.pages.paths) });

  const ssr = Ssr({
    injectTheme: Html.injectTheme,
    source: {
      entry: () => siteEntry,
      template: async () => Html.injectLinks(await fetchInternalHtml(`/__snappy/site`), `site`),
    },
  });
  app.get(`/*`, async request => {
    const { pathname } = new URL(request.url);
    if (!siteEntry.pages.paths.includes(pathname)) {
      return new Response(`Not found`, { status: 404 });
    }

    return ssr.handler(pathname)(request);
  });

  const runtime = ServerRuntime(app, { allowLocalhost: true, host: Config.host, securityHeaders: true });

  ServerServe.listen(runtime, {
    development: { allowedHosts: TrustedHost.hosts(Config.host, true), console: true, hmr: true },
    hostname: `::`,
    port,
    routes: { "/__snappy/admin": adminHtml, "/__snappy/app": appHtml, "/__snappy/site": siteHtml },
  });
};
