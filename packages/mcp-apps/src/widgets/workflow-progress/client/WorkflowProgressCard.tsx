import type { WorkflowCard } from "./WorkflowCard";

import styles from "./WorkflowProgressCard.module.scss";
import { WorkflowProgressMark } from "./WorkflowProgressMark";

export type WorkflowProgressCardProps = { card: WorkflowCard };

export const WorkflowProgressCard = ({ card }: WorkflowProgressCardProps) => (
  <article className={styles.card} data-kind={card.kind} data-tone={card.tone}>
    <header className={styles.head}>
      <WorkflowProgressMark spinning={card.spinning} tone={card.tone} value={card.mark} />
      <span className={styles.label}>{card.label}</span>
      {card.tail === `` ? undefined : <span className={styles.tail}>{card.tail}</span>}
    </header>
    {card.kind === `composite` ? (
      <>
        <div className={styles.track}>
          <span className={styles.fill} style={{ width: `${card.percent}%` }} />
        </div>
        {card.children.length === 0 ? undefined : (
          <div className={styles.children}>
            {card.children.map(child => (
              <WorkflowProgressCard card={child} key={child.id} />
            ))}
          </div>
        )}
      </>
    ) : undefined}
  </article>
);
