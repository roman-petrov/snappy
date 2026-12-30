/* eslint-disable react/hook-use-state */
import { _, Email, Timer } from "@snappy/core";
import { useAsyncSubmit } from "@snappy/ui";
import { useEffect, useState } from "react";

import type { AuthStatus } from "../../../data";

import { AppConfig } from "../../../AppConfig";

export type UseAuthEmailSendConfig = { email: string; onSent?: () => void; request: () => Promise<AuthStatus> };

export const useAuthEmailSend = ({ email, onSent, request }: UseAuthEmailSendConfig) => {
  const [until, setUntil] = useState(0);
  const [, setTick] = useState(0);
  const cooldownSec = Math.max(0, Math.ceil((until - _.now()) / _.second));

  useEffect(
    () => (cooldownSec <= 0 ? undefined : Timer.interval(() => setTick(tick => tick + 1), _.second)),
    [cooldownSec, until],
  );

  const startCooldown = (seconds = AppConfig.authEmailCooldownSec) => setUntil(_.now() + seconds * _.second);
  const { error, loading, setError, wrapSubmit } = useAsyncSubmit<string>();

  const onSend = () => {
    if (loading || cooldownSec > 0) {
      return;
    }
    if (!Email.valid(email)) {
      setError(`invalidEmail`);

      return;
    }
    void wrapSubmit(async () => {
      const result = await request();
      if (result.status === `tooManyRequests`) {
        startCooldown(result.retryAfterSec);
      }
      if (result.status !== `ok`) {
        setError(result.status);

        return;
      }
      startCooldown();
      onSent?.();
    }).catch(() => setError(`unknownError`));
  };

  const send = { cooldownSec, disabled: loading || cooldownSec > 0, error, loading, onSend };

  return { cooldownSec, send, setError, startCooldown };
};
