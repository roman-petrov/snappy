import type { TaskNode } from "@snappy/tasks";

import { useTaskChatState } from "./TaskChat.state";
import { TaskChatView } from "./TaskChat.view";

export type TaskChatProps = { task: TaskNode };

export const TaskChat = (props: TaskChatProps) => <TaskChatView {...useTaskChatState(props)} />;
