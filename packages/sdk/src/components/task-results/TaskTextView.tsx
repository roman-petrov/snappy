import type { TaskNode } from "@snappy/tasks";

import { AiStreamText } from "@snappy/ai-stream";

import { tUi } from "../../Locales";
import { ArtifactList, ResultImage, ViewHeader } from "../task-parts";
import { displayArtifacts, heroImageOf, taskStateLabel, taskText } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";
import { TaskTextActions } from "./TaskTextActions";

export const TaskTextView = ({ task }: { task: TaskNode }) => {
  const hero = heroImageOf(task);
  const text = taskText(task) ?? (task.status === `done` ? tUi(`completedText`) : taskStateLabel(task.status));
  const showText = hero === undefined || (text.trim() !== `` && text.trim() !== `Готово.`);

  return (
    <>
      <ViewHeader view={task.view} />
      {hero === undefined ? undefined : <ResultImage title={hero.title} url={hero.url} />}
      {showText ? (
        <div className={styles.textBody}>
          <AiStreamText text={text} theme="chat" />
        </div>
      ) : undefined}
      {showText && task.status === `done` ? (
        <TaskTextActions key={task.updatedAt} text={text} title={task.title} />
      ) : undefined}
      <ArtifactList artifacts={displayArtifacts(task, hero?.url)} />
    </>
  );
};
