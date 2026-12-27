import type { KnipConfig } from "knip";

const config: KnipConfig = {
  bun: { entry: [`**/*.{test,spec}.{ts,tsx}`] },
  ignore: [`packages/**/generated/**`, `packages/ui/src/Vendor.ts`],
  ignoreDependencies: [`@testing-library/react`, `vitest`],
  ignoreExportsUsedInFile: true,
  ignoreIssues: { "**/*.module.scss.d.ts": [`exports`], "**/entry-server.tsx": [`exports`] },
  vitest: false,
  workspaces: {
    ".": {
      entry: [`auth.ts`, `cspell.config.js`, `eslint.remaining.config.js`, `prisma.config.ts`, `stylelint.config.js`],
      ignoreDependencies: [`@knip/mcp`, `actions-up`, `@snappy/coder-cli`],
      prisma: { config: [], entry: [`packages/db-core/prisma/schema.prisma`] },
    },
    "packages/admin": { entry: [`index.html`], ignoreDependencies: [`@snappy/theme`, `react-dom`] },
    "packages/ai-stream": { ignoreDependencies: [`@fontsource/google-sans-code`, `@snappy/theme`] },
    "packages/ai-stream-lab": {
      entry: [`index.html`, `Dev.ts`],
      ignoreDependencies: [`@snappy/theme`, `@types/react-dom`, `react-dom`],
    },
    "packages/app": {
      entry: [`index.html`, `src/modules/snappy/presets/**/Preset.ts`],
      ignoreDependencies: [`@snappy/theme`],
    },
    "packages/app-router": { ignoreDependencies: [`@snappy/theme`] },
    "packages/app-server": { entry: [`src/core/test/**/*.ts`] },
    "packages/do": {
      ignoreDependencies: [
        `@cspell/dict-ru_ru`,
        `@testing-library/dom`,
        `@typescript-eslint/parser`,
        `cspell`,
        `jscpd`,
        `markdownlint-cli`,
        `stylelint-config-recess-order`,
        `stylelint-config-standard-scss`,
        `stylelint-order`,
      ],
    },
    "packages/do-dev": { entry: [`src/main.ts`] },
    "packages/email": { entry: [`emails/**/*.tsx`], ignoreDependencies: [`@react-email/ui`] },
    "packages/site": {
      entry: [`index.html`, `src/entry-server.tsx`, `src/pages/*.tsx`],
      ignoreDependencies: [`@snappy/theme`, `react-dom`],
    },
    "packages/site-server": { ignoreUnresolved: [`#site-ssr`] },
    "packages/snappy": { entry: [`src/tools/*Tool.ts`] },
    "packages/theme": {
      ignoreDependencies: [`@fontsource-variable/inter`],
      ignoreUnresolved: [`./@fontsource-variable/inter`],
    },
  },
};

export { config as KnipConfig };
