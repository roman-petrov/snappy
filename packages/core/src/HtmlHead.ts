export type HtmlPage = `admin` | `app` | `site`;

const links = (page: HtmlPage) => [
  `<link rel="icon" type="image/svg+xml" href="${page === `site` ? `/` : ``}favicon.svg" />`,
  ...(page === `app` ? [`<link rel="manifest" href="manifest.webmanifest" />`] : []),
];

export const HtmlHead = { links };
