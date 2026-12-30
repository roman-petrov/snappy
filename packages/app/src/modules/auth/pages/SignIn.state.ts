import { useRouterGo } from "@snappy/app-router";
import { Email } from "@snappy/core";
import { useAsyncSubmit } from "@snappy/ui";
import { useState } from "react";

import { AppBase } from "../../../AppBase";
import { r } from "../../../data";
import { Routes } from "../../../Routes";
import { useAuthEmailSend } from "../hooks";

export const useSignInState = () => {
  const [email, setEmail] = useState(``);
  const [password, setPassword] = useState(``);
  const [screen, setScreen] = useState<`form` | `unverified`>(`form`);
  const go = useRouterGo();
  const { error, loading, setError, wrapSubmit } = useAsyncSubmit<string>();

  const {
    cooldownSec,
    send: resend,
    setError: setResendError,
    startCooldown,
  } = useAuthEmailSend({
    email,
    onSent: () => setScreen(`unverified`),
    request: async () => r.auth.sendVerificationEmail(email, AppBase.verifyCallbackUrl),
  });

  const submitDisabled = loading || password === ``;

  const submit = () => {
    if (submitDisabled) {
      return;
    }
    if (!Email.valid(email)) {
      setError(`invalidEmail`);

      return;
    }
    void wrapSubmit(async () => {
      const result = await r.auth.signIn(email, password);
      if (result.status === `emailNotVerified`) {
        setScreen(`unverified`);

        return;
      }
      if (result.status === `tooManyRequests`) {
        setScreen(`unverified`);
        startCooldown(result.retryAfterSec);
        setResendError(`tooManyRequests`);

        return;
      }
      if (result.status !== `ok`) {
        setError(result.status);

        return;
      }
      void go(Routes.$.home, { instant: true });
    }).catch(() => setError(`unknownError`));
  };

  const back = () => {
    setScreen(`form`);
    setError(undefined);
    setResendError(undefined);
  };

  return {
    back,
    cooldownSec,
    email,
    error,
    loading,
    password,
    resend,
    screen,
    setEmail,
    setPassword,
    submit,
    submitDisabled,
  };
};
