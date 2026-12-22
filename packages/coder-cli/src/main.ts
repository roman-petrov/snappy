#!/usr/bin/env bun
/* eslint-disable functional/no-try-statements */
import type { Locale } from "@snappy/intl";

import { Ai, AiModels } from "@snappy/ai";
import { Coder } from "@snappy/coder";
import { CoderStore } from "@snappy/coder-store";
import { Config } from "@snappy/config";
import { Console } from "@snappy/node";
import path from "node:path";

import { Ignore } from "./Ignore";
import { t as makeLocaleT } from "./locales";
import { ModelPrompt } from "./ModelPrompt";
import { Repl } from "./Repl";
import { Theme } from "./Theme";

try {
  const locale: Locale = `ru`;
  const projectRoot = process.cwd();
  const projectRootResolved = path.resolve(projectRoot);
  const aiTunnelKey = Config.aiTunnelKey();
  const t = makeLocaleT(locale);
  const ai = Ai({ aiTunnelKey });
  const chat = await ModelPrompt.prompt({ ai, models: AiModels.items, t });
  const store = CoderStore({ ignore: Ignore, projectRoot: projectRootResolved });
  const { tools } = store;

  const coder = (props: Omit<Parameters<typeof Coder>[0], `locale` | `tools`>) =>
    Coder({ ...props, locale, tools: () => tools });

  await Repl.run({ chatModel: chat, coder, projectRoot: projectRootResolved, t });
  process.exit(0);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  Console.errorLine(Theme.error(message));
  process.exit(1);
}
