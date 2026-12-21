/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
import type { HtmlCache, InjectTheme } from "@snappy/server-module";
import type { FastifyReply, FastifyRequest } from "fastify";

import { MimeType } from "@snappy/core";
import { File } from "@snappy/node";
import { Settings } from "@snappy/ui-core";
import { join } from "node:path";

import { SsrBundle } from "../SsrBundle";
import { SiteSsr, type SsrEntry } from "./SiteSsr";

export type SsrConfig = { injectTheme: InjectTheme };

export const Ssr = ({ injectTheme }: SsrConfig) => {
  const loadTemplateAndEntry = async (clientRoot: string): Promise<{ entry: SsrEntry; template: string }> => {
    const templatePath = join(clientRoot, `index.html`);
    const template = File.read(templatePath);
    const entry = await SsrBundle.load();

    return { entry, template };
  };

  const createCachedSsrHandler = (clientRoot: string, cache: HtmlCache, path: string) => {
    const loadedRef: { promise?: Promise<{ entry: SsrEntry; template: string }> } = {};

    const ensureLoaded = async (): Promise<{ entry: SsrEntry; template: string }> => {
      loadedRef.promise ??= loadTemplateAndEntry(clientRoot);

      return loadedRef.promise;
    };

    return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
      const { locale, theme } = Settings(request);
      const key = `ssr:${path}:${locale}:${theme ?? `system`}`;
      await cache({
        contentType: MimeType.textHtml,
        key,
        load: async () => {
          const { entry: ssrEntry, template } = await ensureLoaded();

          return SiteSsr.build(path, locale, theme, template, ssrEntry, injectTheme);
        },
        reply,
      });
    };
  };

  return { createCachedSsrHandler };
};

export type Ssr = ReturnType<typeof Ssr>;
