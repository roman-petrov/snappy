import type { TaskPageProps } from "./TaskPage";

import { useTaskPageState } from "./TaskPage.state";
import { TaskPageView } from "./TaskPage.view";

export type TaskSessionProps = TaskPageProps;

export const TaskSession = ({ taskId }: TaskSessionProps) => <TaskPageView {...useTaskPageState(taskId)} />;
