/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerApp } from "@snappy/server-module";

export type McpTool = (server: McpServer, context: { root: string }) => void;

export type WidgetDefinition = {
  clientEntry: string;
  csp?: WidgetCsp;
  description: string;
  id: string;
  resourceUri: string;
  server: (context: WidgetServerContext & { host: unknown }) => void;
  title: string;
};

export type WidgetServer<THost> = (context: WidgetServerContext & { host: THost }) => void;

type WidgetCsp = { connectDomains?: readonly string[]; prefersBorder?: boolean };

type WidgetDefinitionInput<THost> = Omit<WidgetDefinition, `server`> & { server: WidgetServer<THost> };

type WidgetServerContext = { app: ServerApp; origin: string; server: McpServer };

const define = <THost>({ server, ...definition }: WidgetDefinitionInput<THost>): WidgetDefinition => ({
  ...definition,
  server: context => server({ ...context, host: context.host as THost }),
});

export const Widget = { define };
