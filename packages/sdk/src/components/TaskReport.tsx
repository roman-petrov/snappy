import type { TaskNode } from "@snappy/tasks";

import { AiStreamText } from "@snappy/ai-stream";
import { Tap } from "@snappy/ui";

import { tUi } from "../Locales";
import { ArtifactList, ViewHeader } from "./task-parts";
import { reportFromTask, reviewLabel } from "./TaskViews.helpers";
import styles from "./TaskViews.module.scss";

export const TaskReport = ({ task }: { task: TaskNode }) => {
  const report = reportFromTask(task);

  return (
    <div className={styles.report}>
      <ViewHeader view={{ kind: `report`, title: report.title }} />
      {report.done === `` ? undefined : (
        <section className={styles.block}>
          <h2 className={styles.blockTitle}>{tUi(`whatDone`)}</h2>
          <div className={styles.textBody}>
            <AiStreamText text={report.done} theme="chat" />
          </div>
        </section>
      )}
      {report.files.length === 0 ? undefined : (
        <section className={styles.block}>
          <h2 className={styles.blockTitle}>{tUi(`changedFiles`)}</h2>
          <ul className={styles.fileList}>
            {report.files.map(file => (
              <li key={file}>{file}</li>
            ))}
          </ul>
        </section>
      )}
      <section className={styles.block}>
        <h2 className={styles.blockTitle}>{tUi(`reportReview`)}</h2>
        <p className={styles.reviewState} data-state={report.reviewState}>
          {reviewLabel(report.reviewState)}
        </p>
        {report.review === undefined ? undefined : (
          <div className={styles.textBody}>
            <AiStreamText text={report.review} theme="chat" />
          </div>
        )}
      </section>
      <section className={styles.block}>
        <h2 className={styles.blockTitle}>{tUi(`checks`)}</h2>
        <p className={styles.plain}>{report.checks}</p>
      </section>
      {report.risks === undefined ? undefined : (
        <section className={styles.block}>
          <h2 className={styles.blockTitle}>{tUi(`risks`)}</h2>
          <p className={styles.plain}>{report.risks}</p>
        </section>
      )}
      {report.features === undefined ? undefined : (
        <section className={styles.block}>
          <h2 className={styles.blockTitle}>{tUi(`newFeatures`)}</h2>
          <p className={styles.plain}>{report.features}</p>
        </section>
      )}
      {report.previewUrl === undefined ? undefined : (
        <p className={styles.artifactActions}>
          <Tap cn={styles.action} link={{ href: report.previewUrl, rel: `noreferrer`, target: `_blank` }}>
            {tUi(`openPreview`)}
          </Tap>
        </p>
      )}
      <ArtifactList artifacts={report.artifacts} />
    </div>
  );
};
