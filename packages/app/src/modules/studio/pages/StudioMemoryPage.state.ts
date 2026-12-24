/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, unicorn/try-complexity */
import { useCallback, useState } from "react";

import type { StudioStyle } from "../core/types";

import { r } from "../../../data";
import { useStudioData } from "../hooks/useStudioData";

export const MEMORY_CATEGORIES = [
  { emoji: `🎨`, id: `color`, label: `Цвета и палитры` },
  { emoji: `✍️`, id: `style`, label: `Стиль и общение` },
  { emoji: `🎬`, id: `taste`, label: `Вкусы` },
  { emoji: `💌`, id: `greeting`, label: `Поздравления` },
  { emoji: `◈`, id: `design`, label: `Дизайн` },
  { emoji: `✨`, id: `general`, label: `Другое` },
] as const;

export const STYLE_OPTIONS: readonly { description: string; id: StudioStyle; label: string }[] = [
  { description: `Коротко и по-человечески, без терминов`, id: `simple`, label: `Просто` },
  { description: `По делу, с понятными пояснениями`, id: `balanced`, label: `Баланс` },
  { description: `Точно и подробно, с деталями`, id: `expert`, label: `Экспертно` },
];

export const memoryCategoryMeta = (category: string) =>
  MEMORY_CATEGORIES.find(item => item.id === category) ?? { emoji: `✨`, id: `general`, label: `Другое` };

export const useStudioMemoryPageState = () => {
  const studio = useStudioData();
  const { preferences, profile, refresh, saveProfile, setPreferences } = studio;
  const [category, setCategory] = useState<string>(`color`);
  const [label, setLabel] = useState(``);
  const [value, setValue] = useState(``);
  const [saving, setSaving] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [note, setNote] = useState<string | undefined>(undefined);
  const [pendingDelete, setPendingDelete] = useState<string | undefined>(undefined);

  const changeStyle = useCallback(
    async (style: StudioStyle) => {
      if (style === profile.style) {
        return;
      }
      try {
        await saveProfile({ style });
        setNote(`Стиль общения: ${STYLE_OPTIONS.find(item => item.id === style)?.label ?? style}`);
        setError(undefined);
      } catch {
        setError(`Не удалось сохранить стиль общения`);
      }
    },
    [profile.style, saveProfile],
  );

  const toggleLearning = useCallback(
    async (learning: boolean) => {
      try {
        await saveProfile({ learning });
        setNote(
          learning
            ? `Обучение включено: новые предпочтения будут предлагаться с подтверждением.`
            : `Обучение выключено: новые предпочтения не предлагаются.`,
        );
        setError(undefined);
      } catch {
        setError(`Не удалось сохранить настройку обучения`);
      }
    },
    [saveProfile],
  );

  const addPreference = useCallback(async () => {
    const cleanLabel = label.trim();
    const cleanValue = value.trim();
    if (cleanLabel === `` || cleanValue === ``) {
      setError(`Заполните название и значение предпочтения`);

      return;
    }
    setSaving(true);
    setError(undefined);
    setNote(undefined);
    try {
      const id = `pref-manual-${crypto.randomUUID()}`;

      const saved = await r.studio.preferenceSave({
        category,
        id,
        key: `manual-${crypto.randomUUID()}`,
        label: cleanLabel.slice(0, 140),
        value: cleanValue.slice(0, 240),
      });
      setPreferences(current => [saved, ...current]);
      setLabel(``);
      setValue(``);
      setNote(`Добавлено в память: ${cleanLabel}`);
    } catch {
      setError(`Не удалось добавить предпочтение`);
    } finally {
      setSaving(false);
    }
  }, [category, label, setPreferences, value]);

  const removePreference = useCallback(
    async (id: string) => {
      try {
        await r.studio.preferenceRemove({ id });
        setPreferences(current => current.filter(item => item.id !== id));
        setPendingDelete(undefined);
        setNote(`Предпочтение удалено`);
      } catch {
        setError(`Не удалось удалить предпочтение`);
      }
    },
    [setPreferences],
  );

  const clearAll = useCallback(async () => {
    if (!confirmClear) {
      setConfirmClear(true);

      return;
    }
    setSaving(true);
    try {
      await r.studio.preferenceClear({});
      setPreferences([]);
      setConfirmClear(false);
      setNote(`Память очищена`);
      setError(undefined);
    } catch {
      setError(`Не удалось очистить память`);
    } finally {
      setSaving(false);
    }
  }, [confirmClear, setPreferences]);

  const refreshAll = useCallback(async () => {
    await refresh();
  }, [refresh]);

  return {
    addPreference,
    cancelClear: () => setConfirmClear(false),
    category,
    changeStyle,
    clearAll,
    confirmClear,
    error,
    label,
    note,
    pendingDelete,
    preferences,
    profile,
    refreshAll,
    removePreference,
    saving,
    setCategory,
    setLabel,
    setPendingDelete,
    setValue,
    toggleLearning,
    value,
  };
};

export type StudioMemoryPageState = ReturnType<typeof useStudioMemoryPageState>;
