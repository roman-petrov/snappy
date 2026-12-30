import { ArrowLeft } from "lucide-react";

import type { useSettingsShellState } from "./SettingsShell.state";

import { AppShell } from "../../../components";
import { t } from "../../../core";
import styles from "./SettingsShell.module.scss";

export type SettingsShellViewProps = ReturnType<typeof useSettingsShellState>;

export const SettingsShellView = ({ back, children, goBack, lead, title, trailing }: SettingsShellViewProps) => {
  const topbarTitle = back ? (
    <>
      <button aria-label={t(`common.back`)} className={styles.backButton} onClick={goBack} type="button">
        <ArrowLeft size={15} />
      </button>
      <h1 className={styles.subTitle}>{title}</h1>
    </>
  ) : undefined;

  return (
    <AppShell active="settings" title={topbarTitle} trailing={trailing}>
      <div className={styles.scroll}>
        <div className={styles.inner}>
          {back ? undefined : <h1 className={styles.pageTitle}>{title}</h1>}
          {lead === undefined ? undefined : <p className={styles.lead}>{lead}</p>}
          <div className={styles.content}>{children}</div>
        </div>
      </div>
    </AppShell>
  );
};
