import type { Locale } from "@snappy/intl";
import type { InjectTheme } from "@snappy/server-module";
import type { ResolvedTheme } from "@snappy/ui-core";

import { HtmlHead, type HtmlPage } from "@snappy/core";

const dataThemePlaceholder = /data-theme="[^"]*"/u;
const htmlLangPlaceholder = /lang="[^"]*"/u;
const systemThemeScript = `<script>document.documentElement.dataset.theme=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'</script>`;

const injectTheme: InjectTheme = (html, theme) => {
  const resolved = theme === `dark` || theme === `light` ? theme : `light`;
  const withTheme = html.replace(dataThemePlaceholder, `data-theme="${resolved}"`);

  return theme === undefined ? withTheme.replace(`<head>`, `<head>${systemThemeScript}`) : withTheme;
};

const prepareIndex = (html: string, locale: Locale, theme: ResolvedTheme | undefined) =>
  injectTheme(html.replace(htmlLangPlaceholder, `lang="${locale}"`), theme);

const injectLinks = (html: string, page: HtmlPage) => {
  const links = HtmlHead.links(page).join(`\n    `);

  return html.replace(`<!-- HTML-HEAD-PLACEHOLDER -->`, ``).replace(`</head>`, `    ${links}\n  </head>`);
};

export const Html = { injectLinks, injectTheme, prepareIndex };
