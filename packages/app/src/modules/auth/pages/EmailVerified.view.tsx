import { Button, Spinner } from "@snappy/ui";

import type { useEmailVerifiedState } from "./EmailVerified.state";

import { t } from "../../../core";
import { Routes } from "../../../Routes";
import { AuthForm, MessageWithLink } from "../components";
import styles from "../components/AuthForm.module.scss";

export type EmailVerifiedViewProps = ReturnType<typeof useEmailVerifiedState>;

export const EmailVerifiedView = ({ failedReason, home, screen }: EmailVerifiedViewProps) =>
  screen === `loading` ? (
    <AuthForm title={t(`auth.emailVerified.loading`)}>
      <Spinner size="xxxl" />
    </AuthForm>
  ) : screen === `done` ? (
    <AuthForm lead={t(`auth.emailVerified.lead`)} title={t(`auth.emailVerified.title`)}>
      <Button cn={styles.primary} onClick={home} text={t(`auth.emailVerified.home`)} type="primary" />
    </AuthForm>
  ) : (
    <MessageWithLink
      lead={t(`auth.emailVerified.failed.${failedReason}.lead`)}
      linkText={t(`auth.signIn.title`)}
      linkTo={Routes.auth.signIn}
      title={t(`auth.emailVerified.failed.${failedReason}.title`)}
    />
  );
