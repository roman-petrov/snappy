import type { LucideIcon } from "lucide-react";

import styles from "./ResultLayout.module.scss";

export const ResultHeader = ({
  icon: Icon,
  meta,
  nested,
  summary,
  title,
}: {
  icon: LucideIcon;
  meta: string;
  nested?: boolean;
  summary: string;
  title: string;
}) => {
  const Heading = nested === true ? `h3` : `h2`;

  return (
    <header className={styles.header}>
      <span aria-hidden className={styles.mark}>
        <Icon size={24} />
      </span>
      <div>
        <span className={styles.meta}>{meta}</span>
        <Heading>{title}</Heading>
        <p>{summary}</p>
      </div>
    </header>
  );
};
