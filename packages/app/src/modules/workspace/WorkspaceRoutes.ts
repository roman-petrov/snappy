import { TaskPage } from "./pages";

export const WorkspaceRoutes = { task: { page: TaskPage, path: `tasks/:taskId` } } as const;
