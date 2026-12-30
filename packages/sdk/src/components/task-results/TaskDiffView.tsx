import type { TaskNode } from "@snappy/tasks";

import { tUi } from "../../Locales";
import { ArtifactList, ViewHeader } from "../task-parts";
import { displayArtifacts, optionalText } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

export const TaskDiffView = ({ task }: { task: TaskNode }) => {
  const diff =
    optionalText(task.view.text) ?? optionalText(task.artifacts.find(artifact => artifact.kind === `diff`)?.text);

  return (
    <>
      <ViewHeader view={{ ...task.view, title: task.view.title ?? tUi(`changes`) }} />
      {diff === undefined ? (
        <p className={styles.fallback}>{tUi(`changesUnavailable`)}</p>
      ) : (
        <pre className={styles.diff}>{diff}</pre>
      )}
      <ArtifactList artifacts={displayArtifacts(task)} />
    </>
  );
};
