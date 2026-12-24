import { useCallback, useState } from "react";

import type { StudioAttachment } from "../core/types";

import { filesToAttachments } from "../core/files";

export const useStudioAttachments = (onError: (message: string) => void) => {
  const [attachments, setAttachments] = useState<StudioAttachment[]>([]);
  const [picking, setPicking] = useState(false);

  const handleFilesPicked = useCallback(
    async (files: File[]) => {
      if (picking) {
        return;
      }
      setPicking(true);
      try {
        const next = await filesToAttachments(files);
        setAttachments(current => [...current, ...next]);
      } catch {
        onError(`Не удалось прочитать файл`);
      } finally {
        setPicking(false);
      }
    },
    [onError, picking],
  );

  const removeAttachment = useCallback((id: string) => {
    setAttachments(current => current.filter(item => item.id !== id));
  }, []);

  const clearAttachments = useCallback(() => {
    setAttachments([]);
  }, []);

  return { attachments, clearAttachments, handleFilesPicked, picking, removeAttachment };
};

export const useStudioSend = ({
  attachments,
  clearAttachments,
  draft,
  onSubmit,
  setDraft,
}: {
  attachments: readonly StudioAttachment[];
  clearAttachments: () => void;
  draft: string;
  onSubmit: (prompt: string, files: StudioAttachment[]) => unknown;
  setDraft: (value: string) => void;
}) =>
  useCallback(() => {
    const prompt = draft.trim();
    if (prompt === `` && attachments.length === 0) {
      return;
    }
    const files = [...attachments];
    setDraft(``);
    clearAttachments();
    void onSubmit(prompt, files);
  }, [attachments, clearAttachments, draft, onSubmit, setDraft]);
