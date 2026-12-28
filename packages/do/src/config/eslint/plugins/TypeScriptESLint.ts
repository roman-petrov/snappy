/* eslint-disable unicorn/filename-case */
import { defineConfig } from "eslint/config";
import pluginTypescriptESLint from "typescript-eslint";

export default defineConfig([
  {
    files: [`**/*.{js,ts,tsx}`],
    languageOptions: { parser: pluginTypescriptESLint.parser, parserOptions: { projectService: true } },
    plugins: { "@typescript-eslint": pluginTypescriptESLint.plugin },
  },
  {
    files: [`**/*.{ts,tsx}`],
    rules: {
      "@typescript-eslint/no-unsafe-class-instance-assignment": `error`,
      "@typescript-eslint/no-unsafe-operand": `error`,
      "@typescript-eslint/no-unused-destructure-type-properties": `error`,
    },
  },
]);
