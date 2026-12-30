import type { WorkspaceExampleId } from "@snappy/workspace-examples";

export const WorkspaceExampleHref = (example: WorkspaceExampleId) =>
  `/app/?${new URLSearchParams({ example }).toString()}`;
