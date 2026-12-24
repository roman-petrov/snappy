import { useRouterGo } from "@snappy/app-router";
import { useCallback, useMemo } from "react";

import { r } from "../../../data";
import { Routes } from "../../../Routes";
import { StudioAiFromSettings } from "../core/ai";
import { imageToPngDataUrl } from "../core/files";

export const useStudioAi = () => {
  const [settings] = r.settings();
  const balance = r.balance();
  const go = useRouterGo();
  const runtime = useMemo(() => (settings === undefined ? undefined : StudioAiFromSettings(settings)), [settings]);
  const direct = settings?.aiTunnelDirect === true && settings.aiTunnelKey.trim() !== ``;
  const hasBalance = balance === undefined ? true : balance.balance > 0;
  const canUseAi = runtime !== undefined && (direct || hasBalance);

  const ensureAi = useCallback(() => {
    if (runtime === undefined) {
      return `loading` as const;
    }
    if (!canUseAi) {
      void go(Routes.billing.topUp);

      return `billing` as const;
    }

    return `ready` as const;
  }, [canUseAi, go, runtime]);

  const persistImage = useCallback(async (dataUrl: string, prompt: string) => {
    const png = await imageToPngDataUrl(dataUrl);
    const created = await r.feed.create({ generationPrompt: prompt, src: png, type: `image` });
    if (created.type !== `image`) {
      throw new Error(`Не удалось сохранить изображение`);
    }

    return created.src;
  }, []);

  return { balance, canUseAi, ensureAi, persistImage, runtime, settings };
};
