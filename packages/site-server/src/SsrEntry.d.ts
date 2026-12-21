declare module "../../../dist/site/server/entry-server.js" {
  import type { Locale } from "@snappy/intl";
  import type { ResolvedTheme } from "@snappy/ui-core";

  import type { SiteMeta } from "./core/SiteSsr";

  export const getMeta: (path: string, locale: Locale) => SiteMeta;

  export const getSchema: (locale: Locale, origin: string) => string;

  export const pages: { paths: readonly string[] };

  export const render: (path: string, locale: Locale, theme: ResolvedTheme | undefined) => string;
}
