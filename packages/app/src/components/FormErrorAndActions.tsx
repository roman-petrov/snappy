import type { ReactNode } from "react";

import { ErrorAlert } from "@snappy/ui";

import { FormActions } from "./FormActions";
import styles from "./FormErrorAndActions.module.scss";

export type FormErrorAndActionsProps = { children: ReactNode; error: string };

export const FormErrorAndActions = ({ children, error }: FormErrorAndActionsProps) => (
  <div className={styles.root}>
    {error === `` ? undefined : (
      <div role="alert">
        <ErrorAlert text={error} />
      </div>
    )}
    <FormActions>{children}</FormActions>
  </div>
);
