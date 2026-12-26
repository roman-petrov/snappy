import type { Command } from "../Command";

export const Verify: Command = {
  children: [`check`, `lint`, `eslint`, `fmt`, `java-format`, `stylelint`, `cspell`, `knip`, `markdownlint`, `jscpd`],
  description: `Check all.`,
  label: `🛡️ Verify`,
  name: `verify`,
  parallel: true,
};
