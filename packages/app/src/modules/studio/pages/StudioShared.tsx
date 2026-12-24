import type { ReactNode } from "react";

import { _ } from "@snappy/core";

import styles from "./StudioPages.module.scss";

export const StudioPageIntro = ({ eyebrow, lead, title }: { eyebrow: string; lead: string; title: string }) => (
  <div className={styles.pageIntro}>
    <span className={styles.eyebrow}>{eyebrow}</span>
    <h1 className={styles.pageTitle}>{title}</h1>
    <p className={styles.pageLead}>{lead}</p>
  </div>
);

export const StudioSectionHead = ({
  children,
  lead,
  title,
}: {
  children?: ReactNode;
  lead: ReactNode;
  title: string;
}) => (
  <div className={styles.cardHead}>
    <div>
      <h2 className={styles.cardTitle}>{title}</h2>
      <p className={styles.cardLead}>{lead}</p>
    </div>
    {children}
  </div>
);

export const StudioNotices = ({ error, note }: { error?: string; note?: string }) => (
  <>
    {error !== undefined && <div className={_.cn(styles.note, styles.noteWarning)}>{error}</div>}
    {note !== undefined && <div className={styles.note}>{note}</div>}
  </>
);
