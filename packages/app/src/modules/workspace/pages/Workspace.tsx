import { useRouteStage } from "@snappy/app-router";

import { useWorkspaceState } from "./Workspace.state";
import { WorkspaceView } from "./Workspace.view";

export const Workspace = () => {
  const { shellPassive } = useRouteStage();

  return (
    <div aria-hidden={shellPassive} inert={shellPassive}>
      <WorkspaceView {...useWorkspaceState()} />
    </div>
  );
};
