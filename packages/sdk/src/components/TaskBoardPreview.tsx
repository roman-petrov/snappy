/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { TaskNode } from "@snappy/tasks";

import { tUi } from "../Locales";
import { DocumentResultPreview } from "../results/DocumentResult";
import { WorkPaper } from "./task-parts";
import { heroImageOf, isReportTask, reportFromTask, reviewLabel, taskText } from "./TaskViews.helpers";
import styles from "./TaskViews.module.scss";

export type TaskBoardPreviewProps = { task: TaskNode; variant?: `active` | `history` };

const excerpt = (source: string) =>
  source
    .slice(0, 900)
    .split(`\n`)
    .map(line => line.trim())
    .filter(line => line !== `` && !/^[ \-:|]+$/u.test(line))
    .map(line =>
      line
        .replace(/^#{1,6}\s+/u, ``)
        .replaceAll(`**`, ``)
        .replaceAll(`__`, ``)
        .replaceAll(`\u0060`, ``)
        .split(`|`)
        .map(part => part.trim())
        .filter(Boolean)
        .join(` · `),
    );

const DocumentPreview = ({ text }: { text: string }) => {
  const [first, ...rest] = excerpt(text);

  return (
    <span className={styles.document} data-board-cover="">
      <strong>{first}</strong>
      {rest.length > 0 ? <span>{rest.join(` `)}</span> : undefined}
    </span>
  );
};

export const TaskBoardPreview = ({ task, variant }: TaskBoardPreviewProps) => {
  const { title, view } = task;
  const { kind, progress, title: viewTitle } = view;
  const text = taskText(task);
  if (variant === `active` && (task.status === `running` || task.status === `queued`)) {
    return <WorkPaper compact task={task} />;
  }
  if (kind === `document`) {
    return (
      <DocumentResultPreview
        fallback={<span className={styles.fallback}>{viewTitle ?? title}</span>}
        task={task}
        variant={variant}
      />
    );
  }
  const hero = heroImageOf(task);
  if (hero !== undefined) {
    return <img alt="" className={styles.image} loading="lazy" src={hero.url} />;
  }
  if (isReportTask(task)) {
    const report = reportFromTask(task);
    const reportText = report.done === `` ? reviewLabel(report.reviewState) : report.done;

    return variant === `history` ? (
      <DocumentPreview text={reportText} />
    ) : (
      <span className={styles.text}>{reportText}</span>
    );
  }
  if ((kind === `text` || kind === `report`) && text !== undefined) {
    return variant === `history` ? <DocumentPreview text={text} /> : <span className={styles.text}>{text}</span>;
  }
  if (kind === `progress` || progress !== undefined) {
    return <span className={styles.progressTitle}>{viewTitle ?? tUi(`working`)}</span>;
  }

  return <span className={styles.fallback}>{viewTitle ?? title}</span>;
};
