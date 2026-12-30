import { useRouterGo } from "@snappy/app-router";
import { Password } from "@snappy/core";
import { useAsyncSubmit } from "@snappy/ui";
import { useState } from "react";

import { r } from "../../../../data";
import { Routes } from "../../../../Routes";

export const useSettingsProfilePasswordState = () => {
  const go = useRouterGo();
  const [currentPassword, setCurrentPassword] = useState(``);
  const [newPassword, setNewPassword] = useState(``);
  const [confirmPassword, setConfirmPassword] = useState(``);
  const { error: submitError, loading, setError, wrapSubmit } = useAsyncSubmit<string>();
  const mismatch = confirmPassword !== `` && newPassword !== confirmPassword;
  const error = mismatch ? `passwordMismatch` : submitError;

  const submitDisabled =
    loading || currentPassword === `` || !Password.valid(newPassword) || newPassword !== confirmPassword;

  const submit = () => {
    if (submitDisabled) {
      return;
    }
    void wrapSubmit(async () => {
      const result = await r.auth.changePassword(currentPassword, newPassword);
      if (result.status !== `ok`) {
        setError(result.status);

        return;
      }
      void go(Routes.settings.profile.root, { replace: true });
    }).catch(() => setError(`unknownError`));
  };

  return {
    confirmPassword,
    currentPassword,
    error,
    loading,
    newPassword,
    setConfirmPassword,
    setCurrentPassword,
    setNewPassword,
    submit,
    submitDisabled,
  };
};
