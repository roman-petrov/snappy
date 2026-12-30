import type { TaskNode } from "@snappy/tasks";

import { useSubagentRowState } from "./SubagentRow.state";
import { SubagentRowView } from "./SubagentRow.view";

export type SubagentRowProps = { child: TaskNode; onOpen: (id: string) => void };

export const SubagentRow = (props: SubagentRowProps) => <SubagentRowView {...useSubagentRowState(props)} />;
