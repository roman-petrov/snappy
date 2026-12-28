/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
import { File } from "@snappy/node";
import { type HtmlCache, HtmlResponse, type InjectTheme } from "@snappy/server-module";
import { join } from "node:path";

import { SsrBundle } from "../SsrBundle";
import { SiteSsr, type SsrEntry } from "./SiteSsr";

export type SsrConfig = { cache?: HtmlCache; injectTheme: InjectTheme; source?: SsrSource };

type SsrSource = { entry: () => Promise<SsrEntry> | SsrEntry; template: () => Promise<string> | string };

export const Ssr = ({ cache, injectTheme, source }: SsrConfig) => {
  const loadDefault = async (clientRoot: string): Promise<{ entry: SsrEntry; template: string }> => {
    const entry = await SsrBundle.load();
    const template = File.read(join(clientRoot, `index.html`));

    return { entry, template };
  };

  const handler = (path: string, clientRoot = ``) => {
    const loaded: { promise?: Promise<{ entry: SsrEntry; template: string }> } = {};

    const load = async () => {
      if (source !== undefined) {
        return { entry: await source.entry(), template: await source.template() };
      }
      loaded.promise ??= loadDefault(clientRoot);

      return loaded.promise;
    };

    return HtmlResponse({
      cache,
      key: `ssr:${path}`,
      load: async (locale, theme) => {
        const { entry, template } = await load();

        return SiteSsr.build(path, locale, theme, template, entry, injectTheme);
      },
    });
  };

  return { handler };
};

export type Ssr = ReturnType<typeof Ssr>;
