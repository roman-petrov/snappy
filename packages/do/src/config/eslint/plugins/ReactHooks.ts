import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";

// Rules run in bun lint. The plugin stays so eslint-disable comments still resolve.
export default defineConfig([
  reactHooks.configs.flat.recommended,
  {
    rules: {
      "react-hooks/config": `off`,
      "react-hooks/error-boundaries": `off`,
      "react-hooks/exhaustive-deps": `off`,
      "react-hooks/gating": `off`,
      "react-hooks/globals": `off`,
      "react-hooks/immutability": `off`,
      "react-hooks/incompatible-library": `off`,
      "react-hooks/preserve-manual-memoization": `off`,
      "react-hooks/purity": `off`,
      "react-hooks/refs": `off`,
      "react-hooks/rules-of-hooks": `off`,
      "react-hooks/set-state-in-effect": `off`,
      "react-hooks/set-state-in-render": `off`,
      "react-hooks/static-components": `off`,
      "react-hooks/unsupported-syntax": `off`,
      "react-hooks/use-memo": `off`,
    },
  },
]);
