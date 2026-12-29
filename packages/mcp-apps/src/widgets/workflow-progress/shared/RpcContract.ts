import { Rpc } from "@snappy/rpc/contract";

import type { Workflow } from "../server/Rpc";

export const RpcScope = Rpc.scope(() => ({ local: true as const }));

export const RpcContract = Rpc.define<{ workflow: Workflow }>()({
  path: `/rpc/workflow-progress`,
  sync: { docs: { workflow: `read` } },
});
