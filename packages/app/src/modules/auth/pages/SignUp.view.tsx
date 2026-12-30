import { Button, PasswordInput } from "@snappy/ui";

import type { useSignUpState } from "./SignUp.state";

import { AppTags } from "../../../AppTags";
import { t } from "../../../core";
import { Routes } from "../../../Routes";
import { AuthEmailForm, SignUpConsent } from "../components";
import { PasswordHint } from "../components/PasswordHint";

export type SignUpViewProps = ReturnType<typeof useSignUpState>;

export const SignUpView = ({
  consented,
  email,
  password,
  send,
  sent,
  setConsented,
  setEmail,
  setPassword,
  submitDisabled,
}: SignUpViewProps) => (
  <AuthEmailForm
    email={email}
    emailLabel={t(`auth.signUp.email`)}
    errorsKey="auth.signUp.errors"
    footer={
      <Button
        link={Routes.auth.signIn}
        text={sent ? t(`auth.signUp.backToSignIn`) : t(`auth.signIn.title`)}
        type="ghost"
      />
    }
    formTitle={t(`auth.signUp.title`)}
    send={send}
    sendingLabel={t(`auth.signUp.submitting`)}
    sendLabel={t(`auth.signUp.submit`)}
    sent={sent}
    sentLead={t(`auth.signUp.checkEmailLead`)}
    sentTitle={t(`auth.signUp.checkEmail`)}
    setEmail={setEmail}
    submitDisabled={submitDisabled}
    submitTag={AppTags.auth.signUp.submit}
  >
    <PasswordInput
      autoComplete="new-password"
      disabled={send.loading}
      label={t(`auth.signUp.password`)}
      onChange={setPassword}
      value={password}
    />
    <PasswordHint disabled={send.loading} onGenerate={setPassword} value={password} />
    <SignUpConsent checked={consented} disabled={send.loading} onChange={setConsented} />
  </AuthEmailForm>
);
