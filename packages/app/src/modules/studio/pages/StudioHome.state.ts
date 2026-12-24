/* eslint-disable no-void */
import { useRouterGo } from "@snappy/app-router";
import { useAsyncEffect } from "@snappy/ui";
import { useCallback, useState } from "react";

import type { StudioAttachment, StudioChatSummary } from "../core/types";

import { r } from "../../../data";
import { Routes } from "../../../Routes";
import { newStudioChatId, seedStudioChat } from "../core/helpers";
import { useStudioAttachments, useStudioSend } from "../hooks/useStudioAttachments";
import { useStudioData } from "../hooks/useStudioData";

export const useStudioHomeState = () => {
  const go = useRouterGo();
  const studio = useStudioData();
  const [chats, setChats] = useState<StudioChatSummary[]>([]);
  const [draft, setDraft] = useState(``);
  const [error, setError] = useState<string | undefined>(undefined);

  const { attachments, clearAttachments, handleFilesPicked, picking, removeAttachment } =
    useStudioAttachments(setError);

  const loadChats = useCallback(async () => {
    try {
      setChats(await r.studio.chatList({}));
    } catch {
      setError(`Не удалось загрузить недавние чаты`);
    }
  }, []);

  useAsyncEffect(async () => {
    await loadChats();
  }, [loadChats]);

  const start = useCallback(
    (rawPrompt: string, extraAttachments: readonly StudioAttachment[] = []) => {
      const prompt = rawPrompt.trim();
      if (prompt === `` && extraAttachments.length === 0) {
        return;
      }
      const chatId = newStudioChatId();
      seedStudioChat(chatId, {
        ...(extraAttachments.length === 0 ? {} : { attachments: [...extraAttachments] }),
        prompt,
      });
      void go(Routes.studio.chat({ chatId }));
    },
    [go],
  );

  const openChat = useCallback(
    (id: string) => {
      void go(Routes.studio.chat({ chatId: id }));
    },
    [go],
  );

  const send = useStudioSend({ attachments, clearAttachments, draft, onSubmit: start, setDraft });

  const removeChat = useCallback(async (id: string) => {
    try {
      await r.studio.chatRemove({ id });
      setChats(current => current.filter(chat => chat.id !== id));
    } catch {
      setError(`Не удалось удалить чат`);
    }
  }, []);

  return {
    ...studio,
    attachments,
    chats,
    draft,
    error,
    goArchive: () => void go(Routes.studio.archive),
    goContext: () => void go(Routes.studio.context),
    goMemory: () => void go(Routes.studio.memory),
    handleFilesPicked,
    openChat,
    picking,
    removeAttachment,
    removeChat,
    send,
    setDraft,
    start,
  };
};

export type StudioHomeState = ReturnType<typeof useStudioHomeState>;
