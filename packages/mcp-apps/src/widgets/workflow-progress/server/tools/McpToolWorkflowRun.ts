/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/no-expression-statements */
import type { McpServer } from "@modelcontextprotocol/server";

import { registerAppTool } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";

import { type WorkflowHostApi, WorkflowProgressResourceUri } from "../../shared";

type McpToolWorkflowRunContext = { host: WorkflowHostApi; origin: string };

export const McpToolWorkflowRun = (server: McpServer, { host, origin }: McpToolWorkflowRunContext) => {
  const inputSchema = z.object({
    script: z
      .enum(host.commands.map(command => command.name) as [string, ...string[]])
      .describe(host.commands.map(({ description, name }) => `${name}: ${description}`).join(`\n`)),
  });

  registerAppTool(
    server,
    `workflow_run`,
    {
      _meta: { ui: { resourceUri: WorkflowProgressResourceUri } },
      description: [
        `Start one monorepo script by name from the script field (each entry is name: what it does).`,
        `Returns immediately so the progress widget can follow the run.`,
        `Call workflow_wait afterwards to get the final log.`,
        `Use the smallest script that fits.`,
        `Names ending in -fix apply fixes; the same name without -fix only checks.`,
        `Parallel composites run independent steps together and wait for every step; sequential composites still run in order.`,
        `Long-running scripts start in the background and return immediately with local URLs.`,
      ].join(` `),
      inputSchema,
    },
    async ({ script }) => {
      const outcome = await host.run(script);
      const structuredContent = { origin, ...outcome.snapshot };

      return outcome.started
        ? {
            content: [{ text: `Started ${script}. Call workflow_wait for the result.`, type: `text` as const }],
            structuredContent,
          }
        : {
            content: [
              { text: `Workflow is already running. Call workflow_wait for the result.`, type: `text` as const },
            ],
            isError: true,
            structuredContent,
          };
    },
  );
};
