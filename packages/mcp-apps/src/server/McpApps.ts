/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-promise-reject */
/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/prefer-add-event-listener */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { _ } from "@snappy/core";

import type { WidgetDefinition } from "./Types";

import { WidgetPackage } from "../build";
import { DevHmr } from "./DevHmr";
import { McpInstructions } from "./McpInstructions";
import { McpTools } from "./tools";
import { WidgetHostServer } from "./WidgetHostServer";
import { WidgetResource } from "./WidgetResource";

type McpAppsConfig = {
  dev?: boolean;
  hosts: Record<string, unknown>;
  root: string;
  widgets: readonly WidgetDefinition[];
};

const serve = async ({ dev = false, hosts, root, widgets }: McpAppsConfig) => {
  const { app, origin, stop: stopHost } = WidgetHostServer();
  const builder = WidgetPackage({ root, widgets });
  const resource = WidgetResource();
  const render = async (id: string) => resource.withOrigin(await builder.html(id), origin, id, dev);
  const hmr = dev ? DevHmr({ app, render, root }) : undefined;

  const server = new McpServer(
    { name: `do`, version: `0.0.0` },
    {
      capabilities: {
        extensions: { [`io.modelcontextprotocol/ui`]: { mimeTypes: [`text/html;profile=mcp-app`] } },
        resources: {},
        tools: {},
      },
      instructions: McpInstructions,
    },
  );

  McpTools.register(server, { root });

  for (const widget of widgets) {
    resource.register(server, widget, { dev, html: async () => builder.html(widget.id), origin });
    widget.server({ app, host: hosts[widget.id], origin, server });
  }

  let stopped = false;

  const stop = async () => {
    if (stopped) {
      return;
    }
    stopped = true;
    hmr?.stop();
    await stopHost();
    await _.attemptAsync(async () => server.close());
  };

  const transport = new StdioServerTransport();
  transport.onclose = () => {
    void stop();
  };

  try {
    await server.connect(transport);
  } catch (error) {
    await stop();
    throw error;
  }

  return { stop };
};

export const McpApps = { serve };
