/* eslint-disable unicorn/filename-case */
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";

import plugins from "./plugins/index";

export const ESLintConfig = defineConfig([
  globalIgnores([
    `.analyze`,
    `.jscpd`,
    `.snappy`,
    `**/dist/**`,
    `**/*.{scss,html,module.scss.d.ts}`,
    `**/packages/*/src/generated/**`,
    `**/packages/app-android/**`,
  ]),
  {
    languageOptions: { globals: { ...globals.browser, ...globals.es2025, ...globals.node } },
    linterOptions: { reportUnusedDisableDirectives: `off` },
  },
  ...plugins,
]);
