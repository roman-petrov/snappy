import { AiStreamText } from "@snappy/ai-stream";

import type { useTaskChatState } from "./TaskChat.state";

import { tUi } from "../../../locales/WorkspaceLocale";
import styles from "../pages/TaskPage.module.scss";
import { ChatArtifactList } from "./ChatArtifactList";
import { MessageAttachments } from "./MessageAttachments";

export type TaskChatViewProps = ReturnType<typeof useTaskChatState>;

export const TaskChatView = ({ artifacts, extra, messages, scroll, trackScroll }: TaskChatViewProps) => (
  <div className={styles.chatScroll} onScroll={trackScroll} ref={scroll}>
    {messages.length === 0 ? (
      <span className={styles.chatEmpty}>{tUi(`emptyChat`)}</span>
    ) : (
      messages.map(message => (
        <div className={message.user ? styles.messageUser : styles.messageAssistant} key={message.id}>
          {message.user ? message.content : <AiStreamText text={message.content} theme="chat" />}
          <MessageAttachments artifacts={artifacts} attachments={message.attachments} />
          <ChatArtifactList artifacts={message.artifacts} />
        </div>
      ))
    )}
    <ChatArtifactList artifacts={extra} title={tUi(`artifacts`)} />
  </div>
);
