/* eslint-disable functional/no-expression-statements */
import { Runner } from "@snappy/do";
import { Console } from "@snappy/node";

import { McpApps } from "../server";
import { DoWorkflowHost, Widgets } from "../widgets";

const fromEnv = process.env[`MCP_SERVER_ROOT`];
const root = fromEnv !== undefined && fromEnv !== `` ? fromEnv : Runner.repoRoot;
const dev = process.env[`MCP_APPS_DEV`] === `1`;

const app = await McpApps.serve({
  dev,
  hosts: { "workflow-progress": DoWorkflowHost({ root }) },
  root,
  widgets: Widgets,
});

const shutdown = () => {
  void app.stop();
};

process.once(`SIGINT`, shutdown);
process.once(`SIGTERM`, shutdown);
process.stdin.once(`end`, shutdown);
process.stdin.once(`close`, shutdown);

Console.errorLine(`Do MCP server running on stdio`);
