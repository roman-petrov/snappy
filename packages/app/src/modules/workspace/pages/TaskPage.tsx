import { TaskSession } from "./TaskSession";

export type TaskPageProps = { taskId: string };

export const TaskPage = ({ taskId }: TaskPageProps) => <TaskSession key={taskId} taskId={taskId} />;
