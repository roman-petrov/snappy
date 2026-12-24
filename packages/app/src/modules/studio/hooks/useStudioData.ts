/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import { useAsyncEffect } from "@snappy/ui";
import { useCallback, useMemo, useState } from "react";

import type { StudioAiContext, StudioContextItem, StudioPreference, StudioProfile } from "../core/types";

import { r } from "../../../data";

const normalizeProfile = (value: undefined | { learning: boolean; style: string }): StudioProfile => ({
  learning: value?.learning ?? true,
  style: value?.style === `simple` || value?.style === `expert` ? value.style : `balanced`,
});

export const useStudioData = () => {
  const [preferences, setPreferences] = useState<StudioPreference[]>([]);
  const [contexts, setContexts] = useState<StudioContextItem[]>([]);
  const [profile, setProfile] = useState<StudioProfile>({ learning: true, style: `balanced` });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);

  const refresh = useCallback(async () => {
    try {
      const [prefs, items, profileRow] = await Promise.all([
        r.studio.preferenceList({}),
        r.studio.contextList({}),
        r.studio.profileGet({}),
      ]);
      setPreferences(prefs);
      setContexts(items as StudioContextItem[]);
      setProfile(normalizeProfile(profileRow));
      setError(undefined);
    } catch {
      setError(`Не удалось загрузить профиль Studio`);
    } finally {
      setLoaded(true);
    }
  }, []);

  useAsyncEffect(async () => {
    await refresh();
  }, [refresh]);

  const context: StudioAiContext = useMemo(
    () => ({ attachments: [], contexts, preferences, profile }),
    [contexts, preferences, profile],
  );

  const saveProfile = useCallback(
    async (patch: Partial<StudioProfile>) => {
      const next = { ...profile, ...patch };
      setProfile(next);
      try {
        const saved = await r.studio.profileSave(next);
        setProfile(normalizeProfile(saved));
      } catch {
        setProfile(profile);
        throw new Error(`Не удалось сохранить настройки`);
      }
    },
    [profile],
  );

  return {
    context,
    contexts,
    error,
    loaded,
    preferences,
    profile,
    refresh,
    saveProfile,
    setContexts,
    setPreferences,
    setProfile,
  };
};
