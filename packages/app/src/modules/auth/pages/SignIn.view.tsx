import { Button, EmailInput, PasswordInput } from "@snappy/ui";

import type { useSignInState } from "./SignIn.state";

import { AppTags } from "../../../AppTags";
import { t } from "../../../core";
import { Routes } from "../../../Routes";
import { AuthEmailActions, authError, AuthForm, AuthSubmitActions } from "../components";

export type SignInViewProps = ReturnType<typeof useSignInState>;

export const SignInView = ({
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
}: SignInViewProps) => (
  <AuthForm
    footer={
      screen === `unverified` ? (
        <Button onClick={back} text={t(`auth.signIn.backToForm`)} type="ghost" />
      ) : (
        <>
          <Button link={Routes.auth.forgotPassword} text={t(`auth.signIn.forgotPassword`)} type="ghost" />
          <Button link={Routes.auth.signUp} text={t(`auth.signIn.signUpLink`)} type="ghost" />
        </>
      )
    }
    lead={screen === `unverified` ? t(`auth.signIn.unverifiedLead`) : undefined}
    submit={screen === `unverified` ? resend.onSend : submit}
    title={screen === `unverified` ? t(`auth.signIn.unverified`) : t(`auth.signIn.title`)}
  >
    {screen === `unverified` ? (
      <AuthEmailActions errorsKey="auth.signIn.errors" {...resend} sendingLabel={t(`auth.signIn.submitting`)} />
    ) : (
      <>
        <EmailInput
          autoComplete="username"
          disabled={loading}
          invalid={error === `invalidEmail`}
          label={t(`auth.signIn.email`)}
          onChange={setEmail}
          value={email}
        />
        <PasswordInput
          autoComplete="current-password"
          disabled={loading}
          label={t(`auth.signIn.password`)}
          onChange={setPassword}
          value={password}
        />
        <AuthSubmitActions
          disabled={submitDisabled}
          error={authError(error, `auth.signIn.errors`, cooldownSec)}
          loading={loading}
          submit={t(`auth.signIn.submit`)}
          submitting={t(`auth.signIn.submitting`)}
          tag={AppTags.auth.signIn.submit}
        />
      </>
    )}
  </AuthForm>
);
