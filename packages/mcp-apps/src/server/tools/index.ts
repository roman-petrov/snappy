/* eslint-disable functional/no-expression-statements */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { McpToolColor } from "./McpToolColor";
import { McpToolConventions } from "./McpToolConventions";

export * from "./McpToolColor";

export * from "./McpToolConventions";

type McpToolsContext = { root: string };

const register = (server: McpServer, { root }: McpToolsContext) => {
  McpToolColor(server, { root });
  McpToolConventions(server, { root });
};

export const McpTools = { register };
