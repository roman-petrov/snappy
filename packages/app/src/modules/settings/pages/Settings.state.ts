import { AiModelChoice, type ModelPurpose } from "@snappy/ai/model";
import { useStoreValue } from "@snappy/store";
import { $locale, $theme, useAsyncEffect } from "@snappy/ui";
import { useState } from "react";

import { r } from "../../../data";

const availability = (purpose: ModelPurpose, enabled: readonly string[] | undefined) => {
  if (enabled === undefined) {
    return undefined;
  }

  return { enabled: enabled.length, total: AiModelChoice.candidates(purpose).length };
};

export const useSettingsState = () => {
  const [email, setEmail] = useState<string>();
  const [settings] = r.settings();
  const theme = useStoreValue($theme);
  const locale = useStoreValue($locale);

  useAsyncEffect(async () => setEmail((await r.auth.user())?.email), [locale]);

  const enabled = settings === undefined ? undefined : AiModelChoice.normalizeEnabled(settings.enabledModels);
  const aiTunnelDirect = settings?.aiTunnelDirect;
  const llmChatEnd = availability(`chat`, enabled?.chat);
  const llmImageEnd = availability(`image`, enabled?.image);
  const llmSpeechEnd = availability(`speechRecognition`, enabled?.speechRecognition);
  const llmVisionEnd = availability(`vision`, enabled?.vision);
  const llmWebSearchEnd = availability(`webSearch`, enabled?.webSearch);

  return { aiTunnelDirect, email, llmChatEnd, llmImageEnd, llmSpeechEnd, llmVisionEnd, llmWebSearchEnd, locale, theme };
};
