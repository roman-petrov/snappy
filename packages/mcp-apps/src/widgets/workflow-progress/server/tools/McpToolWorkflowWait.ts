/* eslint-disable functional/no-expression-statements */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { WorkflowHostApi } from "../../shared";

type McpToolWorkflowWaitContext = { host: WorkflowHostApi };

export const McpToolWorkflowWait = (server: McpServer, { host }: McpToolWorkflowWaitContext) => {
  server.registerTool(
    `workflow_wait`,
    { description: `Wait until the current do workflow run finishes and return its final log.` },
    async () => {
      const snapshot = await host.wait();

      const message =
        snapshot.status === `idle`
          ? `No workflow is running.`
          : snapshot.message === undefined || snapshot.message === ``
            ? `${snapshot.name} ${snapshot.status}.`
            : snapshot.message;

      return { content: [{ text: message, type: `text` as const }], structuredContent: snapshot };
    },
  );
};
