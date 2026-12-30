/* eslint-disable functional/no-expression-statements */
import type { ServerModule } from "@snappy/server-module";
import type { TaskServerPlugin } from "@snappy/tasks";

import { join } from "node:path";

import { App } from "./core";
import { MountAppManifest } from "./mount";

export const AppServer =
  (plugins: readonly TaskServerPlugin[] = []): ServerModule =>
  distDir => {
    const spa = { cacheKeyPrefix: `app:index`, distName: `app`, prefix: `/app` } as const;

    return {
      mount: { prefix: `${spa.prefix}/assets/`, root: join(distDir, spa.distName, `assets`) },
      routes: () => ({ localeTexts: [MountAppManifest()] }),
      run: async ({ app, serveSpa }) => {
        await App({ app, plugins });
        serveSpa(spa);
      },
    };
  };
