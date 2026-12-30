import type { ReactNode, RefObject } from "react";

import { useTaskSheetState } from "./TaskSheet.state";
import { TaskSheetView } from "./TaskSheet.view";

export type TaskSheetProps = {
  children: ReactNode;
  closeRef?: RefObject<HTMLButtonElement | null>;
  label: string;
  onClose: () => void;
};

export const TaskSheet = (props: TaskSheetProps) => <TaskSheetView {...useTaskSheetState(props)} />;
