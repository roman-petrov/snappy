import type { ReactNode } from "react";

import { AppRouter } from "@snappy/app-router";
import { renderToString } from "react-dom/server";

import { AppSite } from "./components";

export type RenderSiteOptions = { header?: ReactNode; path?: string };

export const renderSite = (app: ReactNode, { header, path = `/` }: RenderSiteOptions = {}) =>
  renderToString(
    <AppRouter path={path} ssr>
      {/* Match the client MetricsRoute slot so useId stays stable. */}
      {undefined}
      <AppSite header={header}>{app}</AppSite>
    </AppRouter>,
  );
