import pluginReact from "eslint-plugin-react";
import { defineConfig } from "eslint/config";

/** Bun runs this rule natively; keep the id resolvable for ESLint disable comments. */
const reactPlugin = {
  ...pluginReact,
  rules: {
    ...pluginReact.rules,
    "only-export-components": { create: () => ({}), meta: { schema: [], type: `problem` as const } },
  },
};

export default defineConfig([{ plugins: { react: reactPlugin }, settings: { react: { version: `detect` } } }]);
