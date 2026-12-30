import type { TaskStep } from "@snappy/tasks";

import { useStageRailState } from "./StageRail.state";
import { StageRailView } from "./StageRail.view";

export type StageRailProps = {
  currentStepId: null | string;
  detail?: string;
  expanded: boolean;
  halted?: boolean;
  now?: string;
  onSelect: (id: string) => void;
  onToggle: () => void;
  selectedStepId: string | undefined;
  showNow?: boolean;
  steps: TaskStep[];
};

export const StageRail = (props: StageRailProps) => <StageRailView {...useStageRailState(props)} />;
