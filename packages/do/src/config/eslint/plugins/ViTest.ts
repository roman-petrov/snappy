import pluginVitest from "@vitest/eslint-plugin";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    files: [`**/*.test.ts`, `**/*.test.tsx`],
    plugins: { vitest: pluginVitest },
    rules: {
      "vitest/no-conditional-in-test": `warn`,
      "vitest/padding-around-after-each-blocks": `warn`,
      "vitest/padding-around-all": `warn`,
      "vitest/padding-around-before-all-blocks": `warn`,
      "vitest/padding-around-before-each-blocks": `warn`,
      "vitest/padding-around-describe-blocks": `warn`,
      "vitest/padding-around-expect-groups": `warn`,
      "vitest/prefer-vi-mocked": `warn`,
      "vitest/unbound-method": `warn`,
    },
  },
]);
