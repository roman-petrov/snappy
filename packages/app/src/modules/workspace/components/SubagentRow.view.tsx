import { Tap } from "@snappy/ui";
import { FileText } from "lucide-react";

import type { useSubagentRowState } from "./SubagentRow.state";

import { tUi } from "../../../locales/WorkspaceLocale";
import { TaskPageDetails } from "../pages/TaskPage.helpers";
import styles from "../pages/TaskPage.module.scss";

export type SubagentRowViewProps = ReturnType<typeof useSubagentRowState>;

export const SubagentRowView = ({
  asks,
  child,
  icon: Icon = FileText,
  open,
  preview: Preview,
  price,
  status,
}: SubagentRowViewProps) => (
  <Tap cn={styles.subagent} onClick={open}>
    <span className={styles.subagentIcon} data-status={status}>
      <Icon aria-hidden size={14} />
    </span>
    <span className={styles.subagentBody}>
      <span className={styles.subagentTitle}>{child.title}</span>
      <span className={styles.subagentMeta}>
        {TaskPageDetails.statusLabel(child.status)}
        {price === undefined ? undefined : <span title={tUi(`modelCost`)}>{` · ${price}`}</span>}
      </span>
    </span>
    {Preview === undefined ? undefined : (
      <span data-branch-preview="">
        <Preview task={child} variant="history" />
      </span>
    )}
    {asks ? <span className={styles.subagentAsk}>{tUi(`asks`)}</span> : undefined}
  </Tap>
);
