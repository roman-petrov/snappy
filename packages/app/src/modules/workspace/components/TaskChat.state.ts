import { type UIEvent, useLayoutEffect, useRef } from "react";

import type { TaskChatProps } from "./TaskChat";

import { TaskChatData } from "./TaskChat.helpers";

const { artifactsForMessage, unboundChatArtifacts } = TaskChatData;

export const useTaskChatState = ({ task }: TaskChatProps) => {
  const scroll = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const bottomTolerance = 48;
  useLayoutEffect(() => {
    const area = scroll.current;
    if (area !== null && following.current) {
      area.scrollTop = area.scrollHeight;
    }
  }, [task.messages, task.artifacts]);

  const trackScroll = ({ currentTarget: area }: UIEvent<HTMLDivElement>) => {
    following.current = area.scrollHeight - area.clientHeight - area.scrollTop <= bottomTolerance;
  };

  const { artifacts } = task;

  const messages = task.messages.map(message => ({
    artifacts: artifactsForMessage(task, message.id),
    attachments: message.attachments,
    content: message.content,
    id: message.id,
    user: message.role === `user`,
  }));

  const extra = unboundChatArtifacts(task);

  return { artifacts, extra, messages, scroll, trackScroll };
};
