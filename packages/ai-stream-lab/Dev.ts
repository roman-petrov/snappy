/* eslint-disable functional/no-expression-statements */
import html from "./index.html";

const server = Bun.serve({ development: { hmr: true }, port: 5174, routes: { "/*": html } });

process.stdout.write(`AiStream lab: ${server.url.href}\n`);
