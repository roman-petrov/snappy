import { Button } from "@snappy/ui";

import { AuthForm } from "./AuthForm";
import styles from "./AuthForm.module.scss";

export type MessageWithLinkProps = { lead?: string; linkText: string; linkTo: string; title: string };

export const MessageWithLink = ({ lead, linkText, linkTo, title }: MessageWithLinkProps) => (
  <AuthForm lead={lead} title={title}>
    <Button cn={styles.primary} link={linkTo} text={linkText} type="primary" />
  </AuthForm>
);
