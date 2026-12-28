import pluginRegExp from "eslint-plugin-regexp";
import { defineConfig } from "eslint/config";

export default defineConfig([
  pluginRegExp.configs[`flat/all`],
  {
    rules: {
      "no-control-regex": `off`,
      "no-misleading-character-class": `off`,
      "no-regex-spaces": `off`,
      "prefer-regex-literals": `off`,
      "regexp/no-invalid-regexp": `off`,
      "regexp/no-useless-backreference": `off`,
      "regexp/no-useless-escape": `off`,
      "regexp/prefer-named-capture-group": `off`,
      "regexp/prefer-regexp-exec": `off`,
      "regexp/prefer-regexp-test": `off`,
      "regexp/require-unicode-regexp": `off`,
      "regexp/require-unicode-sets-regexp": `off`,
    },
  },
]);
