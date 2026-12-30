import { Button, NewPasswordInput, PasswordInput } from "@snappy/ui";

import type { useSettingsProfilePasswordState } from "./SettingsProfilePassword.state";

import { FormErrorAndActions } from "../../../../components";
import { t } from "../../../../core";
import { SettingsCard, SettingsShell } from "../../components";

export type SettingsProfilePasswordViewProps = ReturnType<typeof useSettingsProfilePasswordState>;

export const SettingsProfilePasswordView = ({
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
}: SettingsProfilePasswordViewProps) => (
  <SettingsShell back title={t(`settings.profile.password.title`)}>
    <SettingsCard form>
      <PasswordInput
        autoComplete="current-password"
        disabled={loading}
        invalid={error === `invalidCurrentPassword`}
        label={t(`settings.profile.password.current`)}
        onChange={setCurrentPassword}
        value={currentPassword}
      />
      <NewPasswordInput
        disabled={loading}
        label={t(`settings.profile.password.new`)}
        onChange={setNewPassword}
        value={newPassword}
      />
      <PasswordInput
        autoComplete="new-password"
        disabled={loading}
        invalid={error === `passwordMismatch`}
        label={t(`settings.profile.password.confirm`)}
        onChange={setConfirmPassword}
        onEnter={submit}
        value={confirmPassword}
      />
      <FormErrorAndActions error={error === undefined ? `` : t(`settings.profile.password.errors.${error}`)}>
        <Button
          disabled={submitDisabled}
          onClick={submit}
          text={loading ? t(`settings.profile.password.submitting`) : t(`settings.profile.password.submit`)}
          type="primary"
        />
      </FormErrorAndActions>
    </SettingsCard>
  </SettingsShell>
);
