/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-try-statements */
/* eslint-disable no-await-in-loop */
import { ScssPlugin } from "@snappy/do/bundler";
import { Console, Directory, File } from "@snappy/node";
import { build } from "bun";
import { join } from "node:path";

import type { WidgetDefinition } from "../server";

type WidgetPackageConfig = { root: string; widgets: readonly WidgetDefinition[] };

export const WidgetPackage = ({ root, widgets }: WidgetPackageConfig) => {
  const outDir = (id: string) => join(root, `dist`, `widgets`, id);
  const distHtml = (id: string) => join(root, `dist`, `widgets`, `${id}.html`);
  const assetPath = (out: string, href: string) => join(out, href.replace(/^\.\//u, ``).replace(/^\//u, ``));
  const failedHtml = (id: string) => `<!doctype html><html lang="en"><body>Failed to build widget ${id}.</body></html>`;

  const inlineHtml = (out: string, html: string) => {
    const withCss = html.replaceAll(/<link[^>]+rel="stylesheet"[^>]*>/gu, match => {
      const href = /href="(?<href>[^"]+)"/u.exec(match)?.groups?.[`href`];
      if (href === undefined) {
        return match;
      }

      return `<style>${File.read(assetPath(out, href))}</style>`;
    });

    return withCss.replaceAll(/<script[^>]+src="(?<src>[^"]+)"[^>]*><\/script>/gu, (match, src: string) => {
      const file = assetPath(out, src);
      if (!File.exists(file)) {
        return match;
      }

      return `<script type="module">${File.read(file)}</script>`;
    });
  };

  const buildWidget = async (widget: WidgetDefinition): Promise<number> => {
    const out = outDir(widget.id);
    Directory.remove(out);
    Directory.ensure(out);

    const result = await build({
      entrypoints: [widget.clientEntry],
      minify: true,
      naming: { asset: `[name]-[hash].[ext]`, chunk: `[name]-[hash].[ext]`, entry: `[name]-[hash].[ext]` },
      outdir: out,
      plugins: [ScssPlugin({ root })],
      splitting: false,
      target: `browser`,
      throw: false,
    });

    if (!result.success) {
      for (const log of result.logs) {
        Console.errorLine(log.message);
      }

      return 1;
    }

    const htmlFile = (await Directory.async.entries(out)).find(entry => entry.name.endsWith(`.html`))?.name;
    if (htmlFile === undefined) {
      Console.errorLine(`HTML entrypoint was not emitted for widget ${widget.id}`);

      return 1;
    }

    Directory.ensure(join(root, `dist`, `widgets`));
    File.write(distHtml(widget.id), inlineHtml(out, File.read(join(out, htmlFile))));
    Directory.remove(out);

    return 0;
  };

  const html = async (id: string) => {
    const widget = widgets.find(item => item.id === id);
    if (widget === undefined) {
      return failedHtml(id);
    }

    const exitCode = await buildWidget(widget);

    return exitCode === 0 ? File.read(distHtml(id)) : failedHtml(id);
  };

  const run = async () => {
    for (const widget of widgets) {
      const exitCode = await buildWidget(widget);
      if (exitCode !== 0) {
        return exitCode;
      }
    }

    return 0;
  };

  return { html, run };
};
