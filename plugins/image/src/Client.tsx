/* eslint-disable react/only-export-components */
import { heroImageOf } from "@snappy/sdk";
import { defineClientPlugin, type PluginComposerProps } from "@snappy/sdk/contract";
import { GuidedBrief } from "@snappy/sdk/guided-brief";
import { TaskBoardPreview, TaskDetailView } from "@snappy/sdk/task-views";
import { Image as ImageIcon } from "lucide-react";

import styles from "./Client.module.scss";
import { tUi } from "./Locales";
import { manifest } from "./Manifest";

const ImageBoardView = ({ task }: { task: Parameters<typeof TaskBoardPreview>[0][`task`] }) => {
  const imageUrl = heroImageOf(task)?.url;
  if (imageUrl === undefined) {
    return <TaskBoardPreview task={task} />;
  }

  return (
    <span className={styles.pluginImagePreview}>
      <img alt="" className={styles.pluginImage} loading="lazy" src={imageUrl} />
    </span>
  );
};

const ImageBrief = ({ onInsertDraft }: PluginComposerProps) => (
  <GuidedBrief
    fields={[tUi(`imageSubject`), tUi(`imageComposition`), tUi(`imageMood`), tUi(`imageFormat`)]}
    onInsertDraft={onInsertDraft}
    title={tUi(`imageBrief`)}
  />
);

export default defineClientPlugin({
  boardView: ({ task }) => <ImageBoardView task={task} />,
  composer: ImageBrief,
  detailView: ({ onUseArtifact, task }) => <TaskDetailView onUseArtifact={onUseArtifact} task={task} />,
  icon: ImageIcon,
  manifest,
  shortName: { en: `Photo`, ru: `Фото` },
});
