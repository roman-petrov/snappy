/* eslint-disable react/only-export-components */
import { defineClientPlugin, type PluginDetailProps } from "@snappy/sdk/contract";
import { heroImageOf, PaperImage, TaskBoardPreview, TaskDetailView } from "@snappy/sdk/task-views";
import { ArrowUpRight, FileText } from "lucide-react";

import styles from "./Client.module.scss";
import { tUi } from "./Locales";
import { manifest } from "./Manifest";

const cover = (task: PluginDetailProps[`task`]): PluginDetailProps[`task`] | undefined => {
  if (heroImageOf(task) !== undefined) {
    return task;
  }

  const childCover = (index: number): PluginDetailProps[`task`] | undefined => {
    const child = task.children[index];
    if (child === undefined) {
      return undefined;
    }

    const result = cover(child);

    return result?.status === `done` ? result : childCover(index - 1);
  };

  return childCover(task.children.length - 1);
};

const AssistantResult = ({ onOpenTask, task }: PluginDetailProps) => (
  <>
    {task.children.map(child => {
      const result = cover(child);
      const photo = result === undefined ? undefined : heroImageOf(result);

      return photo !== undefined && result?.status === `done` ? (
        <div className={styles.result} key={child.id}>
          <PaperImage title={result.title} url={photo.url} />
          {onOpenTask === undefined ? undefined : (
            <button onClick={() => onOpenTask(result.id)} type="button">
              <span>{tUi(`latestVersion`)}</span>
              {result.title}
              <ArrowUpRight aria-hidden size={16} />
            </button>
          )}
        </div>
      ) : undefined;
    })}
    <TaskDetailView task={task} />
  </>
);

export default defineClientPlugin({
  boardImage: task => heroImageOf(cover(task) ?? task),
  boardView: ({ task, variant }) => <TaskBoardPreview task={cover(task) ?? task} variant={variant} />,
  detailView: AssistantResult,
  icon: FileText,
  manifest,
  shortName: { en: `Assistant`, ru: `Помощник` },
});
