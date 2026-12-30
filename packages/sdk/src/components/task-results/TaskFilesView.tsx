import type { TaskNode } from "@snappy/tasks";

import { tUi } from "../../Locales";
import { ArtifactList, ViewHeader } from "../task-parts";
import { displayArtifacts, optionalText, stringList } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

export const TaskFilesView = ({ task }: { task: TaskNode }) => {
  const files = stringList(task.view.data?.[`files`]);

  return (
    <>
      <ViewHeader view={{ ...task.view, title: task.view.title ?? tUi(`files`) }} />
      {files.length === 0 ? undefined : (
        <ul className={styles.fileList}>
          {files.map(file => (
            <li key={file}>{file}</li>
          ))}
        </ul>
      )}
      {optionalText(task.view.text) === undefined ? undefined : <p className={styles.plain}>{task.view.text}</p>}
      <ArtifactList artifacts={displayArtifacts(task)} />
    </>
  );
};
