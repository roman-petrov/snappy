import { useRef, useState } from "react";

import { r } from "../../../data";

export const useSettingsAiTunnelState = () => {
  const [settings, patch] = r.settings();
  const aiTunnelDirect = settings?.aiTunnelDirect ?? false;
  const [savingMode, setSavingMode] = useState(false);
  const [savingKey, setSavingKey] = useState(false);
  const [keyFailed, setKeyFailed] = useState(false);
  const [modeFailed, setModeFailed] = useState(false);
  const pendingKey = useRef<Promise<void> | undefined>(undefined);
  const [keyDraft, setKeyDraft] = useState<string>();
  const tunnelKey = keyDraft ?? settings?.aiTunnelKey ?? ``;
  const loading = settings === undefined || savingMode;

  const toggleDirect = async () => {
    if (loading) {
      return;
    }
    setSavingMode(true);
    setModeFailed(false);
    await pendingKey.current;
    try {
      await patch({ aiTunnelDirect: !aiTunnelDirect });
    } catch {
      setModeFailed(true);
    } finally {
      setSavingMode(false);
    }
  };

  const saveKey = async () => {
    setSavingKey(true);
    setKeyFailed(false);
    try {
      await patch({ aiTunnelKey: tunnelKey });
      setKeyDraft(undefined);
    } catch {
      setKeyFailed(true);
    } finally {
      setSavingKey(false);
    }
  };

  const tunnelKeyBlur = () => {
    if (aiTunnelDirect && !savingKey && tunnelKey !== (settings?.aiTunnelKey ?? ``)) {
      pendingKey.current = saveKey();
    }
  };

  const setTunnelKey = (value: string) => {
    setKeyDraft(value);
    setKeyFailed(false);
  };

  return {
    aiTunnelDirect,
    failed: modeFailed || keyFailed,
    loading,
    savingKey,
    setTunnelKey,
    toggleDirect,
    tunnelKey,
    tunnelKeyBlur,
  };
};
