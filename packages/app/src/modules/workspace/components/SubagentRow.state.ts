import { useTaskPlugin } from "@snappy/sdk/registry";

import type { SubagentRowProps } from "./SubagentRow";

import { WorkspaceFormat } from "../core/WorkspaceFormat";
import { TaskPageDetails } from "../pages/TaskPage.helpers";

export const useSubagentRowState = ({ child, onOpen }: SubagentRowProps) => {
  const plugin = useTaskPlugin(child.pluginId);
  const icon = plugin?.icon;
  const preview = plugin?.boardView;
  const asks = TaskPageDetails.childAsks(child);
  const status = asks ? `waiting_human` : child.status;
  const price = child.spentRub > 0 ? WorkspaceFormat.price(child.spentRub) : undefined;
  const open = () => onOpen(child.id);

  return { asks, child, icon, open, preview, price, status };
};
