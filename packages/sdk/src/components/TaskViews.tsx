import type { TaskNode } from "@snappy/tasks";

import { tUi } from "../Locales";
import { DocumentResult } from "../results/DocumentResult";
import { ArtifactList, ViewHeader, WorkPaper } from "./task-parts";
import { TaskDiffView, TaskFallbackView, TaskFilesView, TaskPreviewView, TaskTextView } from "./task-results";
import { TaskMediaView } from "./TaskMediaView";
import { TaskReport } from "./TaskReport";
import { displayArtifacts, isReportTask, optionalText } from "./TaskViews.helpers";
import styles from "./TaskViews.module.scss";

export type TaskDetailViewProps = { onUseArtifact?: (id: string) => void; task: TaskNode };

export const TaskDetailView = ({ onUseArtifact, task }: TaskDetailViewProps) => {
  const { view } = task;
  if (task.status === `running` || task.status === `queued`) {
    return <WorkPaper task={task} />;
  }
  if (view.kind === `document`) {
    return <DocumentResult fallback={<TaskFallbackView task={task} />} task={task} />;
  }
  if (view.kind === `image`) {
    return <TaskMediaView kind="image" onUseArtifact={onUseArtifact} task={task} />;
  }
  if (view.kind === `video`) {
    return <TaskMediaView kind="video" task={task} />;
  }
  if (isReportTask(task)) {
    return <TaskReport task={task} />;
  }
  if ([`chat`, `question`, `text`].includes(view.kind)) {
    return <TaskTextView task={task} />;
  }
  if (view.kind === `files`) {
    return <TaskFilesView task={task} />;
  }
  if (view.kind === `diff`) {
    return <TaskDiffView task={task} />;
  }
  if (view.kind === `preview`) {
    return <TaskPreviewView task={task} />;
  }
  if (view.kind === `terminal`) {
    return (
      <>
        <ViewHeader view={{ ...view, title: view.title ?? tUi(`terminal`) }} />
        {optionalText(view.text) === undefined ? (
          <p className={styles.fallback}>{tUi(`logUnavailable`)}</p>
        ) : (
          <pre className={styles.diff}>{view.text}</pre>
        )}
        <ArtifactList artifacts={displayArtifacts(task)} />
      </>
    );
  }

  return <TaskFallbackView task={task} />;
};
