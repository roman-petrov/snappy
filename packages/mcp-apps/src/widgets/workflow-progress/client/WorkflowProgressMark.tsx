import type { WorkflowCardTone } from "./WorkflowCard";

import styles from "./WorkflowProgressMark.module.scss";

export type WorkflowProgressMarkProps = { spinning?: boolean; tone: WorkflowCardTone; value: string };

export const WorkflowProgressMark = ({ spinning = false, tone, value }: WorkflowProgressMarkProps) =>
  spinning ? (
    <span aria-hidden="true" className={styles.spin} />
  ) : (
    <span aria-hidden="true" className={styles.mark} data-tone={tone}>
      {value}
    </span>
  );
