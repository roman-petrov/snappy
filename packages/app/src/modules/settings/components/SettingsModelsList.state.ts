import { AiModelChoice, type EnabledModels, type ModelLocale } from "@snappy/ai/model";
import { Language } from "@snappy/ui";
import { useEffect, useRef, useState } from "react";

import type { SettingsModelsListProps } from "./SettingsModelsList";

import { r } from "../../../data";
import { replacementModelId, sameModelIds, saveErrorCode } from "./SettingsModelsList.helpers";

type SettingsModelsListError = { code: `lastChat` | `save` | `unknown`; replacementId?: string };

const localeOf = (): ModelLocale => (Language.locale() === `en` ? `en` : `ru`);

export const useSettingsModelsListState = ({ purpose }: SettingsModelsListProps) => {
  const [settings, patch] = r.settings();
  const locale = localeOf();
  const [query, setQuery] = useState(``);
  const [enabledOnly, setEnabledOnly] = useState(false);
  const confirmed = AiModelChoice.normalizeEnabled(settings?.enabledModels);
  const [draft, setDraft] = useState<string[] | undefined>(undefined);
  const [pending, setPending] = useState<readonly string[]>([]);
  const [errors, setErrors] = useState<Record<string, SettingsModelsListError>>({});
  const draftRef = useRef<string[] | undefined>(undefined);
  const queue = useRef(Promise.resolve());
  const generation = useRef(0);
  draftRef.current = draft;

  useEffect(() => {
    if (draft !== undefined && settings !== undefined && sameModelIds(draft, confirmed[purpose])) {
      setDraft(undefined);
    }
  }, [confirmed, draft, purpose, settings]);

  useEffect(() => {
    if ((draft ?? confirmed[purpose]).length > 1) {
      setErrors(current => {
        if (!Object.values(current).some(error => error.code === `lastChat`)) {
          return current;
        }

        return Object.fromEntries(Object.entries(current).filter(([, error]) => error.code !== `lastChat`));
      });
    }
  }, [confirmed, draft, purpose]);

  const enabledIds = draft ?? confirmed[purpose];

  const groups = AiModelChoice.groups(AiModelChoice.candidates(purpose)).map(group => ({
    cost: group.cost,
    rows: group.items.map(item => ({
      description: AiModelChoice.description(item, purpose, locale),
      enabled: enabledIds.includes(item.name),
      error: errors[item.name],
      id: item.name,
      pending: pending.includes(item.name),
      title: AiModelChoice.title(item, locale),
    })),
  }));

  const toggle = (id: string) => {
    if (settings === undefined || pending.includes(id)) {
      return;
    }

    const currentIds = draftRef.current ?? confirmed[purpose];
    const on = !currentIds.includes(id);
    const currentEnabled: EnabledModels = { ...confirmed, [purpose]: [...currentIds] };
    const result = AiModelChoice.toggle({ enabled: currentEnabled, id, on, purpose });

    if (!result.ok) {
      setErrors(current => ({
        ...current,
        [id]: {
          code: `lastChat`,
          replacementId: replacementModelId(
            AiModelChoice.candidates(purpose).map(item => item.name),
            currentIds,
            id,
          ),
        },
      }));

      return;
    }

    const nextIds = result.enabled[purpose];
    const started = generation.current;
    draftRef.current = nextIds;
    setDraft(nextIds);
    setPending(current => [...current, id]);
    setErrors(current => Object.fromEntries(Object.entries(current).filter(([key]) => key !== id)));

    queue.current = queue.current.then(async () => {
      if (started !== generation.current) {
        setPending(current => current.filter(item => item !== id));

        return undefined;
      }

      const persist = async () => {
        const saved = await patch({ enabledModels: { [purpose]: nextIds } });
        const savedIds = AiModelChoice.normalizeEnabled(saved.enabledModels)[purpose];
        if (!sameModelIds(savedIds, nextIds)) {
          throw new Error(`save`);
        }
      };

      try {
        await persist();
      } catch (error) {
        generation.current += 1;
        draftRef.current = undefined;
        setDraft(undefined);
        setPending([]);
        setErrors(current => ({ ...current, [id]: { code: saveErrorCode(error) } }));
      } finally {
        setPending(current => current.filter(item => item !== id));
      }

      return undefined;
    });
  };

  const needle = query.toLowerCase().trim();

  const visible = groups
    .map(group => ({
      ...group,
      rows: group.rows.filter(
        row =>
          (!enabledOnly || row.enabled || row.error !== undefined) &&
          [row.title, row.id, row.description].some(text => text.toLowerCase().includes(needle)),
      ),
    }))
    .filter(group => group.rows.length > 0);

  const reset = () => {
    setQuery(``);
    setEnabledOnly(false);
  };

  return {
    enabledOnly,
    groups: visible,
    loading: settings === undefined,
    purpose,
    query,
    reset,
    setEnabledOnly,
    setQuery,
    toggle,
  };
};
