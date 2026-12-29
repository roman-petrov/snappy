import { fileURLToPath } from "node:url";

import { Widget } from "../../server";
import { WorkflowProgressServer } from "./server";
import { WorkflowProgressResourceUri } from "./shared";

export const WorkflowProgressWidget = Widget.define({
  clientEntry: fileURLToPath(new URL(`client/index.html`, import.meta.url)),
  csp: { prefersBorder: false },
  description: `Live progress of a do workflow run.`,
  id: `workflow-progress`,
  resourceUri: WorkflowProgressResourceUri,
  server: WorkflowProgressServer.register,
  title: `Workflow progress`,
});

export * from "./server";

export * from "./shared";
