import type { ReactNode } from "react";

import { _ } from "@snappy/core";

import styles from "./SettingsCard.module.scss";

export type SettingsCardProps = { children: ReactNode; cn?: string; form?: boolean; lead?: string; title?: ReactNode };

export const SettingsCard = ({ children, cn, form = false, lead, title }: SettingsCardProps) => {
  const hasHeader = title !== undefined || lead !== undefined;

  return (
    <section className={_.cn(styles.block, form && styles.form, cn)}>
      {hasHeader ? (
        <div className={styles.header}>
          {title === undefined ? undefined : typeof title === `string` ? (
            <h2 className={styles.title}>{title}</h2>
          ) : (
            title
          )}
          {lead === undefined ? undefined : <span className={styles.lead}>{lead}</span>}
        </div>
      ) : undefined}
      <div className={styles.rows}>{children}</div>
    </section>
  );
};
