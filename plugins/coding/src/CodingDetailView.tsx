import type { PluginDetailProps } from "@snappy/sdk/contract";

import { heroImageOf } from "@snappy/sdk";
import { TaskDetailView } from "@snappy/sdk/task-views";

import styles from "./Client.module.scss";
import { tUi } from "./Locales";

export const CodingDetailView = ({ onUseArtifact, task }: PluginDetailProps) => {
  const answer = task.messages
    .findLast(message => message.role === `assistant` && message.content.trim() !== ``)
    ?.content.trim();

  const request = task.messages.findLast(message => message.role === `user`)?.content.trim();

  const showSummary =
    task.status === `done` &&
    answer !== undefined &&
    answer !== `Готово.` &&
    answer !== task.view.text?.trim() &&
    [`chat`, `image`, `preview`, `text`].includes(task.view.kind);

  return (
    <div className={styles.pluginCodingDetail}>
      {showSummary ? (
        <div className={styles.summary}>
          <h2>{tUi(`summary`)}</h2>
          <p>{answer}</p>
        </div>
      ) : request !== undefined &&
        request !== `` &&
        request !== task.title &&
        task.status === `done` &&
        heroImageOf(task) !== undefined ? (
        <div className={styles.summary}>
          <h2>{tUi(`lastRequest`)}</h2>
          <p>{request}</p>
        </div>
      ) : undefined}
      <TaskDetailView onUseArtifact={onUseArtifact} task={task} />
    </div>
  );
};
