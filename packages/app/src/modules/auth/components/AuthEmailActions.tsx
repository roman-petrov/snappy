import { CooldownButton } from "@snappy/ui";

import { FormErrorAndActions } from "../../../components";
import { authError } from "./AuthError";
import styles from "./AuthForm.module.scss";

export type AuthEmailActionsProps = {
  cooldownSec: number;
  disabled: boolean;
  error?: string;
  errorsKey: string;
  loading: boolean;
  onSend: () => void;
  sendingLabel: string;
  sendLabel?: string;
  submit?: boolean;
  tag?: string;
};

export const AuthEmailActions = ({
  cooldownSec,
  disabled,
  error,
  errorsKey,
  loading,
  onSend,
  sendingLabel,
  sendLabel,
  submit = false,
  tag,
}: AuthEmailActionsProps) => (
  <div aria-busy={loading} aria-live="polite">
    <FormErrorAndActions error={authError(error, errorsKey, cooldownSec)}>
      <CooldownButton
        cn={styles.primary}
        cooldownSec={cooldownSec}
        disabled={disabled}
        large
        loading={loading}
        loadingText={sendingLabel}
        onClick={submit ? undefined : onSend}
        submit={submit}
        tag={tag}
        text={sendLabel}
        type="primary"
      />
    </FormErrorAndActions>
  </div>
);
