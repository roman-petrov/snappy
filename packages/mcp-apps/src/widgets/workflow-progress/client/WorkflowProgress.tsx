import { useWorkflowProgressState } from "./WorkflowProgress.state";
import { WorkflowProgressView } from "./WorkflowProgress.view";

export const WorkflowProgress = () => <WorkflowProgressView {...useWorkflowProgressState()} />;
