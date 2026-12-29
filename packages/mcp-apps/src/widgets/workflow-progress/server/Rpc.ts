import { RpcScope, type WorkflowHostApi, WorkflowUserId } from "../shared";

type WorkflowConfig = { host: WorkflowHostApi };

export const Workflow = ({ host }: WorkflowConfig) => {
  const source = {
    live: (listener: (userId: string, data: unknown) => void) =>
      host.subscribe(() => listener(WorkflowUserId, host.snapshot())),
  };

  const progress = RpcScope.doc(source, () => host.snapshot());

  return { rpc: progress };
};

export type Workflow = ReturnType<typeof Workflow>;
