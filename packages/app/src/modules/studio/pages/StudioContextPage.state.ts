/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unsafe-type-assertion, unicorn/try-complexity */
import { useCallback, useState } from "react";

import type { StudioContextItem } from "../core/types";

import { r } from "../../../data";
import { describeImage } from "../core/ai";
import { fileToImageDataUrl } from "../core/files";
import { useStudioAi } from "../hooks/useStudioAi";
import { useStudioData } from "../hooks/useStudioData";

export const CONTEXT_KINDS = [
  { description: `Текст, инструкции, факты о вас`, emoji: `📝`, id: `text`, label: `Текст` },
  { description: `Название, миссия, tone of voice`, emoji: `◈`, id: `brand`, label: `Бренд` },
  { description: `Любимые стили, эстетика, референсы`, emoji: `🎨`, id: `taste`, label: `Вкусы` },
] as const;

export type ManualContextKind = (typeof CONTEXT_KINDS)[number][`id`];

export const contextKindMeta = (kind: string) => {
  if (kind === `image`) {
    return { emoji: `🖼️`, label: `Изображение` };
  }

  return CONTEXT_KINDS.find(item => item.id === kind) ?? { emoji: `📝`, label: `Текст` };
};

export const useStudioContextPageState = () => {
  const studio = useStudioData();
  const ai = useStudioAi();
  const { contexts, setContexts } = studio;
  const [kind, setKind] = useState<ManualContextKind>(`text`);
  const [title, setTitle] = useState(``);
  const [content, setContent] = useState(``);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [note, setNote] = useState<string | undefined>(undefined);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [editTitle, setEditTitle] = useState(``);
  const [editContent, setEditContent] = useState(``);
  const [pendingDelete, setPendingDelete] = useState<string | undefined>(undefined);

  const addContext = useCallback(async () => {
    const cleanTitle = title.trim();
    const cleanContent = content.trim();
    if (cleanTitle === `` || cleanContent === ``) {
      setError(`Заполните название и содержимое контекста`);

      return;
    }
    setBusy(true);
    setError(undefined);
    setNote(undefined);
    try {
      const saved = (await r.studio.contextSave({
        content: cleanContent.slice(0, 20_000),
        enabled: true,
        id: `ctx-${crypto.randomUUID()}`,
        kind,
        src: ``,
        title: cleanTitle.slice(0, 120),
      })) as StudioContextItem;
      setContexts(current => [saved, ...current]);
      setTitle(``);
      setContent(``);
      setNote(`Контекст «${saved.title}» добавлен и применяется`);
    } catch {
      setError(`Не удалось сохранить контекст`);
    } finally {
      setBusy(false);
    }
  }, [content, kind, setContexts, title]);

  const uploadImageContext = useCallback(
    async (file: File) => {
      if (uploading) {
        return;
      }
      setUploading(true);
      setError(undefined);
      setNote(undefined);
      try {
        const dataUrl = await fileToImageDataUrl(file);
        const src = await ai.persistImage(dataUrl, `Studio context image: ${file.name}`);
        let description = ``;
        if (ai.runtime !== undefined && ai.canUseAi) {
          try {
            description = await describeImage(
              ai.runtime,
              dataUrl,
              `Опиши изображение как глобальный контекст пользователя: важные цвета, стиль, композиция, настроение, что стоит учитывать в будущих задачах. Кратко, 2–4 предложения, по-русски.`,
            );
          } catch {
            description = ``;
          }
        }
        const cleanTitle = file.name.replace(/\.[^.]+$/u, ``).trim() || `Изображение-референс`;

        const saved = (await r.studio.contextSave({
          content: (description.trim() || `Визуальный референс: ${cleanTitle}`).slice(0, 20_000),
          enabled: true,
          id: `ctx-${crypto.randomUUID()}`,
          kind: `image`,
          src,
          title: cleanTitle.slice(0, 120),
        })) as StudioContextItem;
        setContexts(current => [saved, ...current]);
        setNote(`Изображение «${saved.title}» добавлено в глобальный контекст`);
      } catch {
        setError(`Не удалось добавить изображение`);
      } finally {
        setUploading(false);
      }
    },
    [ai, setContexts, uploading],
  );

  const toggleContext = useCallback(
    async (item: StudioContextItem) => {
      const next = { ...item, enabled: !item.enabled };
      setContexts(current => current.map(entry => (entry.id === item.id ? next : entry)));
      try {
        const saved = (await r.studio.contextSave({
          content: next.content,
          enabled: next.enabled,
          id: next.id,
          kind: next.kind,
          src: next.src,
          title: next.title,
        })) as StudioContextItem;
        setContexts(current => current.map(entry => (entry.id === item.id ? saved : entry)));
      } catch {
        setContexts(current => current.map(entry => (entry.id === item.id ? item : entry)));
        setError(`Не удалось переключить контекст`);
      }
    },
    [setContexts],
  );

  const startEdit = useCallback((item: StudioContextItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditContent(item.content);
    setPendingDelete(undefined);
  }, []);

  const cancelEdit = useCallback(() => {
    setEditingId(undefined);
    setEditTitle(``);
    setEditContent(``);
  }, []);

  const saveEdit = useCallback(
    async (item: StudioContextItem) => {
      const cleanTitle = editTitle.trim();
      const cleanContent = editContent.trim();
      if (cleanTitle === `` || cleanContent === ``) {
        setError(`Название и содержимое не могут быть пустыми`);

        return;
      }
      try {
        const saved = (await r.studio.contextSave({
          content: cleanContent.slice(0, 20_000),
          enabled: item.enabled,
          id: item.id,
          kind: item.kind,
          src: item.src,
          title: cleanTitle.slice(0, 120),
        })) as StudioContextItem;
        setContexts(current => current.map(entry => (entry.id === item.id ? saved : entry)));
        cancelEdit();
        setNote(`Контекст «${saved.title}» обновлён`);
        setError(undefined);
      } catch {
        setError(`Не удалось обновить контекст`);
      }
    },
    [cancelEdit, editContent, editTitle, setContexts],
  );

  const removeContext = useCallback(
    async (id: string) => {
      try {
        await r.studio.contextRemove({ id });
        setContexts(current => current.filter(item => item.id !== id));
        setPendingDelete(undefined);
        setNote(`Контекст удалён`);
      } catch {
        setError(`Не удалось удалить контекст`);
      }
    },
    [setContexts],
  );

  return {
    addContext,
    busy,
    cancelEdit,
    content,
    contexts,
    editContent,
    editingId,
    editTitle,
    error,
    kind,
    note,
    pendingDelete,
    removeContext,
    saveEdit,
    setContent,
    setEditContent,
    setEditTitle,
    setKind,
    setPendingDelete,
    setTitle,
    startEdit,
    title,
    toggleContext,
    uploadImageContext,
    uploading,
  };
};

export type StudioContextPageState = ReturnType<typeof useStudioContextPageState>;
