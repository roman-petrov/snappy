import { Logo, SystemButtons } from "@snappy/ui";

import type { useAuthFormState } from "./AuthForm.state";

import { PaperPlane } from "../../../components/PaperPlane";
import { t } from "../../../core";
import styles from "./AuthForm.module.scss";
import { Flight } from "./Flight";

export type AuthFormViewProps = ReturnType<typeof useAuthFormState>;

export const AuthFormView = ({ children, footer, lead, submit, title }: AuthFormViewProps) => (
  <div className={styles.page}>
    <header className={styles.header}>
      <div className={styles.brand}>
        <PaperPlane />
        <Logo />
      </div>
      <SystemButtons />
    </header>
    <aside className={styles.intro}>
      <div className={styles.introTitle}>
        {t(`auth.common.titleLine1`)}
        <span>{t(`auth.common.titleLine2`)}</span>
      </div>
      <p className={styles.introLead}>{t(`auth.common.lead`)}</p>
      <Flight />
    </aside>
    <main className={styles.main}>
      <section className={styles.panel}>
        <div aria-live="polite" className={styles.panelHead}>
          <h1 className={styles.panelTitle}>{title}</h1>
          {lead === undefined ? undefined : <p className={styles.panelLead}>{lead}</p>}
        </div>
        <form className={styles.form} noValidate onSubmit={submit}>
          {children}
        </form>
        {footer === undefined ? undefined : <div className={styles.footer}>{footer}</div>}
      </section>
    </main>
  </div>
);
