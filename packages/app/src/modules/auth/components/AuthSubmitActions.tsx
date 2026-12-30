import { Button } from "@snappy/ui";

import { FormErrorAndActions } from "../../../components";
import styles from "./AuthForm.module.scss";

export type AuthSubmitActionsProps = {
  disabled: boolean;
  error: string;
  loading: boolean;
  submit: string;
  submitting: string;
  tag?: string;
};

export const AuthSubmitActions = ({ disabled, error, loading, submit, submitting, tag }: AuthSubmitActionsProps) => (
  <div aria-busy={loading} aria-live="polite">
    <FormErrorAndActions error={error}>
      <Button
        cn={styles.primary}
        disabled={disabled}
        large
        submit
        tag={tag}
        text={loading ? submitting : submit}
        type="primary"
      />
    </FormErrorAndActions>
  </div>
);
