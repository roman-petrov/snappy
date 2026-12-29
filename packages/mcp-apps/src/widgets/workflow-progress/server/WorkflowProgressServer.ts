/* eslint-disable functional/no-expression-statements */
import { Rpc } from "@snappy/rpc/server";

import type { WidgetServer } from "../../../server";

import { RpcContract, type WorkflowHostApi, WorkflowUserId } from "../shared";
import { Workflow } from "./Rpc";
import { McpToolWorkflowProgress, McpToolWorkflowRun, McpToolWorkflowWait } from "./tools";

const register: WidgetServer<WorkflowHostApi> = ({ app, host, origin, server }) => {
  const workflow = Workflow({ host });

  Rpc.mount(app, RpcContract, {
    context: () => ({ local: true as const }),
    modules: { workflow },
    userId: () => WorkflowUserId,
  });

  McpToolWorkflowRun(server, { host, origin });
  McpToolWorkflowWait(server, { host });
  McpToolWorkflowProgress(server, { host });
};

export const WorkflowProgressServer = { register };
