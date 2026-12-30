/* eslint-disable functional/no-expression-statements */
import type { McpServer } from "@modelcontextprotocol/server";

import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";

import { type WorkflowHostApi, WorkflowProgressResourceUri } from "../../shared";

type McpToolWorkflowProgressContext = { host: WorkflowHostApi };

export const McpToolWorkflowProgress = (server: McpServer, { host }: McpToolWorkflowProgressContext) => {
  registerAppTool(
    server,
    `workflow_progress`,
    {
      _meta: { ui: { resourceUri: WorkflowProgressResourceUri, visibility: [`app`] } },
      description: `Read the live progress snapshot of the current or last do workflow run.`,
    },
    () => {
      const snapshot = host.snapshot();

      return { content: [{ text: JSON.stringify(snapshot), type: `text` as const }], structuredContent: snapshot };
    },
  );
};
