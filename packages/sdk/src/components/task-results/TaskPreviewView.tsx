import type { TaskNode } from "@snappy/tasks";

import { tUi } from "../../Locales";
import { ArtifactList, MediaLinks, ViewHeader } from "../task-parts";
import { displayArtifacts, optionalText, safeMediaUrl } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

export const TaskPreviewView = ({ task }: { task: TaskNode }) => {
  const url = safeMediaUrl(task.view.url);

  return (
    <>
      <ViewHeader view={{ ...task.view, title: task.view.title ?? tUi(`preview`) }} />
      {url === undefined ? (
        <p className={styles.fallback}>
          {task.view.url === undefined || task.view.url.trim() === ``
            ? tUi(`previewUnavailable`)
            : tUi(`linkUnavailable`)}
        </p>
      ) : (
        <MediaLinks title={task.view.title ?? `preview`} url={url} />
      )}
      {optionalText(task.view.text) === undefined ? undefined : <p className={styles.caption}>{task.view.text}</p>}
      <ArtifactList artifacts={displayArtifacts(task, url)} />
    </>
  );
};
