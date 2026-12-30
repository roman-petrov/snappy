import type { TaskArtifact } from "@snappy/tasks";

import { PaperImage } from "@snappy/sdk/task-views";
import { FileText } from "lucide-react";

import styles from "../pages/TaskPage.module.scss";
import { TaskChatData } from "./TaskChat.helpers";

const { chatAttachments } = TaskChatData;

export type MessageAttachmentsProps = { artifacts: TaskArtifact[]; attachments: unknown[] };

const previewTail = 12;

export const MessageAttachments = ({ artifacts, attachments }: MessageAttachmentsProps) => {
  const items = chatAttachments(attachments);

  return items.length === 0 ? undefined : (
    <div className={styles.messageAttachments}>
      {items.map(item => {
        const key = item.id ?? `${item.name}-${item.size}-${item.dataUrl?.slice(-previewTail) ?? ``}`;

        const url =
          item.artifactId !== undefined && item.artifactId !== ``
            ? artifacts.find(file => file.id === item.artifactId && file.kind === `image`)?.url
            : item.dataUrl;

        return item.mime.startsWith(`image/`) && url !== undefined && url !== `` ? (
          <span className={styles.messageAttachment} key={key}>
            <PaperImage cn={styles.messageAttachmentImg} title={item.name} url={url} />
            {item.name}
          </span>
        ) : (
          <span className={styles.messageAttachment} key={key}>
            <FileText aria-hidden size={11} />
            {item.name}
          </span>
        );
      })}
    </div>
  );
};
