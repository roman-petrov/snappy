/* eslint-disable functional/no-expression-statements */
import type { Locale } from "@snappy/intl";

import { MimeType } from "@snappy/core";
import { type ResolvedTheme, Settings } from "@snappy/ui-core";

import type { HtmlCache } from "./Types";

export type HtmlResponseConfig = {
  cache?: HtmlCache;
  key: string;
  load: (locale: Locale, theme: ResolvedTheme | undefined) => Promise<string> | string;
};

export const HtmlResponse = ({ cache, key, load }: HtmlResponseConfig) => {
  const render = async (request: Request): Promise<Response> => {
    const { locale, theme } = Settings(request);
    const body = async () => load(locale, theme);
    if (cache === undefined) {
      return new Response(await body(), { headers: { "content-type": MimeType.textHtml } });
    }

    return cache({ contentType: MimeType.textHtml, key: `${key}:${locale}:${theme ?? `system`}`, load: body, request });
  };

  return render;
};

export type HtmlResponse = ReturnType<typeof HtmlResponse>;
