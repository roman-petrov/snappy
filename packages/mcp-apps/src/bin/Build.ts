/* eslint-disable functional/no-expression-statements */
/* eslint-disable unicorn/no-process-exit */
import { Runner } from "@snappy/do";

import { WidgetPackage } from "../build";
import { Widgets } from "../widgets";

const result = await WidgetPackage({ root: Runner.repoRoot, widgets: Widgets }).run();

process.exit(result);
