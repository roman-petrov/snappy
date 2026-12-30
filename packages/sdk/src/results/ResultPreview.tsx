import type { LucideIcon } from "lucide-react";

import styles from "./ResultLayout.module.scss";

const previewLimit = 2;

export const ResultPreview = ({
  entries,
  icon: Icon,
  kind,
  label,
  title,
  variant,
}: {
  entries: readonly string[];
  icon: LucideIcon;
  kind: string;
  label: string;
  title: string;
  variant?: `active` | `history`;
}) => (
  <span className={styles.preview} data-board-cover="" data-result={kind} data-variant={variant}>
    <span className={styles.previewTop}>
      <span aria-hidden className={styles.mark}>
        <Icon size={16} />
      </span>
      <span className={styles.meta}>{label}</span>
    </span>
    <strong>{title}</strong>
    <span className={styles.previewEntries}>
      {entries.slice(0, previewLimit).map(entry => (
        <span key={entry}>{entry}</span>
      ))}
    </span>
  </span>
);
