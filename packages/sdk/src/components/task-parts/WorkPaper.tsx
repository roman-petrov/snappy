import type { TaskNode } from "@snappy/tasks";

import { Clock, CodeXml, FileText, Image } from "lucide-react";

import { tUi } from "../../Locales";
import styles from "../TaskViews.module.scss";

export const WorkPaper = ({ compact = false, task }: { compact?: boolean; task: TaskNode }) => {
  const queued = task.status === `queued`;
  const status = queued ? tUi(`waitingToStart`) : tUi(`working`);

  const step =
    task.steps.find(item => item.status === `running` && item.id === task.currentStepId) ??
    task.steps.find(item => item.status === `running`) ??
    task.steps.find(item => item.id === task.currentStepId && item.status === `pending`);

  const stage = queued ? status : (step?.title ?? task.view.detail ?? task.view.title ?? status);
  const detail = queued ? undefined : step?.detail?.trim();
  const Icon = queued ? Clock : task.pluginId === `coding` ? CodeXml : task.pluginId === `image` ? Image : FileText;
  const complete = task.steps.filter(item => item.status === `done` || item.status === `skipped`).length;

  return (
    <output className={styles.workPaper} data-compact={compact} data-queued={queued}>
      <span aria-hidden className={styles.paperLayers}>
        <span className={styles.paperLayer} />
        <span className={styles.paperLayer} />
        <span className={styles.paperFace}>
          <Icon size={20} />
          <span className={styles.paperGlint} />
        </span>
      </span>
      <span className={styles.workCopy} key={step?.id ?? status}>
        <span className={styles.workStatus}>
          {status}
          {task.steps.length > 0 && compact ? (
            <span>
              {complete} / {task.steps.length}
            </span>
          ) : undefined}
        </span>
        {stage === status ? undefined : <span className={styles.workStage}>{stage}</span>}
      </span>
      {compact || detail === undefined || detail === `` || detail === stage ? undefined : (
        <span className={styles.workDetail} data-step-detail="" key={`detail-${step?.id ?? status}`}>
          {detail}
        </span>
      )}
      {task.steps.length > 0 ? (
        <span aria-hidden className={styles.segments}>
          {task.steps.map(item => (
            <span data-state={queued && item.status === `running` ? `pending` : item.status} key={item.id} />
          ))}
        </span>
      ) : undefined}
    </output>
  );
};
