import type { TaskNode } from "@snappy/tasks";

import { CircleAlert, CircleCheck, CirclePause, CircleStop, MessageCircleQuestion } from "lucide-react";

import { tUi } from "../../Locales";
import { ArtifactList, ResultImage, ViewHeader } from "../task-parts";
import { displayArtifacts, heroImageOf, optionalText, taskStateLabel } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

export const TaskFallbackView = ({ task }: { task: TaskNode }) => {
  const { status, steps, view } = task;
  const { detail, kind, progress, text, title } = view;
  const hero = heroImageOf(task);
  if (kind === `progress` || progress !== undefined) {
    const Icon = {
      cancelled: CircleStop,
      done: CircleCheck,
      failed: CircleAlert,
      paused: CirclePause,
      queued: undefined,
      running: undefined,
      waiting_human: MessageCircleQuestion,
    }[status];

    const heading = status === `done` ? (optionalText(title) ?? taskStateLabel(status)) : taskStateLabel(status);

    const context =
      optionalText(detail) ?? (status === `done` ? undefined : steps.find(item => item.status === `running`)?.title);

    return (
      <div className={styles.detailProgress} data-status={status}>
        <span className={styles.progressTitle} role={status === `failed` ? `alert` : undefined}>
          {Icon === undefined ? undefined : <Icon aria-hidden size={18} />}
          {heading}
        </span>
        {context === undefined || [heading, task.title].includes(context) ? undefined : (
          <span className={styles.progressDetail}>{context}</span>
        )}
        {hero === undefined ? undefined : <ResultImage title={hero.title} url={hero.url} />}
        <ArtifactList artifacts={displayArtifacts(task, hero?.url)} />
      </div>
    );
  }

  return (
    <>
      <ViewHeader view={{ ...view, title: title ?? tUi(`result`) }} />
      {hero === undefined ? undefined : <ResultImage title={hero.title} url={hero.url} />}
      {optionalText(text) === undefined ? undefined : <p className={styles.plain}>{text}</p>}
      {optionalText(text) === undefined && hero === undefined ? (
        <p className={styles.fallback}>{tUi(`viewUnavailable`)}</p>
      ) : undefined}
      <ArtifactList artifacts={displayArtifacts(task, hero?.url)} />
    </>
  );
};
