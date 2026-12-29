/* eslint-disable functional/no-expression-statements */
import { HttpConstants, MimeType } from "@snappy/core";
import { Console } from "@snappy/node";
import { Runtime, ServerApp } from "@snappy/server-module";
import { ServerServe } from "@snappy/server/serve";

import workflowProgressHtml from "../widgets/workflow-progress/client/index.html";

type WidgetPreviewConfig = { port?: number };

export const WidgetPreview = ({ port }: WidgetPreviewConfig = {}) => {
  const app = ServerApp();
  app.get(`/*`, () => new Response(`MCP Apps preview`, { headers: { "content-type": MimeType.textPlain } }));
  const server = ServerServe.listen(Runtime(app), {
    development: { console: true, hmr: true },
    hostname: HttpConstants.loopback,
    plain: true,
    port: port ?? 0,
    routes: { "/workflow-progress": workflowProgressHtml },
  });

  Console.logLine(`MCP Apps preview: ${server.url.href}`);

  return server;
};
