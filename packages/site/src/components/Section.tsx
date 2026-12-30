import type { ReactNode } from "react";

import { Title } from "@snappy/ui";

import styles from "./Section.module.scss";

export type SectionProps = { children: ReactNode; id?: string; lead: string; title: string };

export const Section = ({ children, id, lead, title }: SectionProps) => (
  <section className={styles.section} id={id}>
    <div className={styles.head}>
      <Title as="h2" lead={lead} level={1} title={title} />
    </div>
    <div className={styles.body}>{children}</div>
  </section>
);
