/* eslint-disable functional/no-expression-statements */
import { Runner } from "@snappy/do";
import { Console } from "@snappy/node";

import { WidgetPreview } from "../preview";

process.chdir(Runner.repoRoot);

const port = process.env[`MCP_APPS_DEV_PORT`];
const server = WidgetPreview({ port: port === undefined ? undefined : Number(port) });

process.on(`SIGINT`, () => {
  void server.stop(true).then(() => {
    process.exit(0);
  });
});

Console.logLine(`Press Ctrl+C to stop.`);
