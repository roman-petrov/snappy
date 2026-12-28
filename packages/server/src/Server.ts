/* eslint-disable functional/no-expression-statements */
import { AdminServer } from "@snappy/admin-server";
import { AppServer } from "@snappy/app-server";
import { Config, ConfigValues } from "@snappy/config";
import { _, HttpConstants } from "@snappy/core";
import { type RuntimeData, ServerApp } from "@snappy/server-module";
import { SiteServer } from "@snappy/site-server";
import { join } from "node:path";

import { Html } from "./Html";
import { HtmlCache } from "./HtmlCache";
import { Modules } from "./Modules";
import { ServerRuntime } from "./ServerRuntime";
import { Spa } from "./ServeSpa";
import { Static } from "./Static";

export const Server = async () => {
  const distDir = join(process.cwd(), `dist`);
  const app = ServerApp();
  const htmlCache = HtmlCache();
  const shared = { app, distDir, htmlCache, injectTheme: Html.injectTheme, prepareIndex: Html.prepareIndex };
  const modules = [SiteServer, AppServer, AdminServer];

  Static.register(
    app,
    modules.map(factory => factory(distDir).mount),
  );
  await Modules.run(modules, { ...shared, serveSpa: Spa(shared) });

  const runtime = ServerRuntime(app, {
    host: Config.host,
    production: ConfigValues.production(),
    securityHeaders: true,
  });

  Bun.serve<RuntimeData>({
    fetch: runtime.fetch,
    hostname: `0.0.0.0`,
    maxRequestBodySize: _.mb(HttpConstants.bodyLimitMb),
    port: HttpConstants.httpsPort,
    tls: Config.ssl(),
    websocket: runtime.websocket,
  });
};
