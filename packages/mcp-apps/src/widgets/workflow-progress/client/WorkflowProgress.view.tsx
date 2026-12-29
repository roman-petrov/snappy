import type { useWorkflowProgressState } from "./WorkflowProgress.state";

import styles from "./WorkflowProgress.module.scss";
import { WorkflowProgressCard } from "./WorkflowProgressCard";

export type WorkflowProgressViewProps = ReturnType<typeof useWorkflowProgressState>;

export const WorkflowProgressView = ({
  boardRef,
  boardStyle,
  boardTone,
  cards,
  chips,
  clock,
  counts,
  detail,
  fillStyle,
  message,
  percent,
  statusLabel,
  title,
}: WorkflowProgressViewProps) => (
  <article className={styles.board} data-tone={boardTone} ref={boardRef} style={boardStyle}>
    <header className={styles.head}>
      <div className={styles.copy}>
        <span className={styles.kicker}>do</span>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.detail}>{detail}</p>
      </div>
      <div className={styles.meta}>
        <span className={styles.status} data-tone={boardTone}>
          {statusLabel}
        </span>
        <span className={styles.clock}>{clock}</span>
      </div>
    </header>
    <section className={styles.meter}>
      <div className={styles.meterRow}>
        <span className={styles.counts}>{counts}</span>
        <span className={styles.percent}>{percent}</span>
      </div>
      <div className={styles.track}>
        <span className={styles.fill} style={fillStyle} />
      </div>
      {chips.length === 0 ? undefined : (
        <div className={styles.chips}>
          {chips.map(chip => (
            <span className={styles.chip} data-tone={chip.tone} key={chip.text}>
              {chip.text}
            </span>
          ))}
        </div>
      )}
    </section>
    {cards.length === 0 ? (
      <div className={styles.empty}>
        <span className={styles.emptyMark}>○</span>
        <span>No steps yet.</span>
      </div>
    ) : (
      <section aria-label="Workflow tasks" className={styles.cards}>
        {cards.map(card => (
          <WorkflowProgressCard card={card} key={card.id} />
        ))}
      </section>
    )}
    {message === `` ? undefined : (
      <details className={styles.error}>
        <summary className={styles.errorSummary}>Error</summary>
        <pre className={styles.errorText}>{message}</pre>
      </details>
    )}
  </article>
);
