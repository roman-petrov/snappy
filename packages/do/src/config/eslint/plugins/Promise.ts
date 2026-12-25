/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// @ts-expect-error There are no types for "eslint-plugin-promise"" at the moment.
import pluginPromise from "eslint-plugin-promise";
import { defineConfig } from "eslint/config";

// Rules run in bun lint. The plugin stays so eslint-disable comments still resolve.
export default defineConfig([
  pluginPromise.configs[`flat/recommended`],
  {
    rules: {
      "promise/always-return": `off`,
      "promise/avoid-new": `off`,
      "promise/catch-or-return": `off`,
      "promise/no-callback-in-promise": `off`,
      "promise/no-native": `off`,
      "promise/no-nesting": `off`,
      "promise/no-new-statics": `off`,
      "promise/no-promise-in-callback": `off`,
      "promise/no-return-in-finally": `off`,
      "promise/no-return-wrap": `off`,
      "promise/param-names": `off`,
      "promise/valid-params": `off`,
    },
  },
]);
