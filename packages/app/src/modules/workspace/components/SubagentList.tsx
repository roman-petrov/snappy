import type { TaskNode } from "@snappy/tasks";

import { TaskPageDetails } from "../pages/TaskPage.helpers";
import styles from "../pages/TaskPage.module.scss";
import { SubagentRow } from "./SubagentRow";

const { childAsks } = TaskPageDetails;

export type SubagentListProps = { items: TaskNode[]; onOpen: (id: string) => void };

export const SubagentList = ({ items, onOpen }: SubagentListProps) => (
  <div className={styles.subagentList}>
    {[...items.filter(childAsks), ...items.filter(child => !childAsks(child))].map(child => (
      <div key={child.id}>
        <SubagentRow child={child} onOpen={onOpen} />
        {child.children.length > 0 ? <SubagentList items={child.children} onOpen={onOpen} /> : undefined}
      </div>
    ))}
  </div>
);
