import { AiConstants, type AiImageQuality } from "@snappy/ai";
import { useEffect, useRef, useState } from "react";

import { r } from "../../../../data";
import { imageQualityAfterSaveError } from "./SettingsModelsImage.helpers";

export const useSettingsModelsImageState = () => {
  const [settings, patch] = r.settings();
  const confirmed = settings?.llmImageQuality ?? AiConstants.imageQuality[0];
  const [draft, setDraft] = useState<AiImageQuality | undefined>(undefined);
  const [error, setError] = useState(false);
  const draftRef = useRef(draft);
  const generation = useRef(0);
  const qualityValue = draft ?? confirmed;
  const qualityOptions = AiConstants.imageQuality;
  draftRef.current = draft;

  useEffect(() => {
    if (draft !== undefined && settings?.llmImageQuality === draft) {
      setDraft(undefined);
    }
  }, [draft, settings?.llmImageQuality]);

  const selectQuality = async (quality: AiImageQuality) => {
    if (settings === undefined || quality === qualityValue) {
      return;
    }
    const started = generation.current + 1;
    generation.current = started;
    draftRef.current = quality;
    setDraft(quality);
    setError(false);
    try {
      await patch({ llmImageQuality: quality });
    } catch {
      const latest = draftRef.current;
      const restored = imageQualityAfterSaveError(started, generation.current, confirmed, latest);
      if (started !== generation.current) {
        return;
      }
      draftRef.current = restored;
      setDraft(restored === confirmed ? undefined : restored);
      setError(true);
    }
  };

  return { error, qualityOptions, qualityValue, selectQuality };
};
