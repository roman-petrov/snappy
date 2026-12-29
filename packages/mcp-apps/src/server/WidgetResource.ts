/* eslint-disable functional/no-expression-statements */
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import type { WidgetDefinition } from "./Types";

import { HmrClient } from "../build";

const mimeType = `text/html;profile=mcp-app`;

export const WidgetResource = () => {
  const withOrigin = (html: string, origin: string, widgetId: string, dev = false) => {
    const meta = [
      `<meta name="mcp-apps-origin" content="${origin}" />`,
      `<meta name="mcp-apps-widget" content="${widgetId}" />`,
      ...(dev ? [`<script>${HmrClient.script}</script>`] : []),
    ].join(``);

    return html.replace(`<head>`, `<head>${meta}`);
  };

  const register = (
    server: McpServer,
    widget: WidgetDefinition,
    { dev = false, html, origin }: { dev?: boolean; html: () => Promise<string>; origin: string },
  ) => {
    const socketOrigin = origin.replace(`http`, `ws`);
    const connectDomains = [origin, socketOrigin, ...(widget.csp?.connectDomains ?? [])];
    const ui = { csp: { connectDomains }, prefersBorder: widget.csp?.prefersBorder ?? false };

    server.registerResource(
      widget.id,
      widget.resourceUri,
      { _meta: { ui }, description: widget.description, mimeType, title: widget.title },
      async () => ({
        contents: [
          { _meta: { ui }, mimeType, text: withOrigin(await html(), origin, widget.id, dev), uri: widget.resourceUri },
        ],
      }),
    );
  };

  return { register, withOrigin };
};
