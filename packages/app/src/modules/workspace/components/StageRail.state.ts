import { useId } from "react";

import type { StageRailProps } from "./StageRail";

export const useStageRailState = ({
  currentStepId,
  detail,
  halted = false,
  now,
  onSelect,
  selectedStepId,
  showNow = true,
  steps,
  ...rest
}: StageRailProps) => {
  const listId = useId();
  const doneCount = steps.filter(step => step.status === `done` || step.status === `skipped`).length;
  const summary = showNow ? now : undefined;

  const stages = steps.map(step => {
    const interrupted = halted && step.status === `running`;
    const status = interrupted ? `pending` : step.status;
    const selected = selectedStepId === step.id;
    const current = !halted && status === `running` && step.id === currentStepId;
    const select = () => onSelect(step.id);

    return { current, interrupted, select, selected, status, step };
  });

  return { ...rest, detail, doneCount, listId, now, stages, summary };
};
