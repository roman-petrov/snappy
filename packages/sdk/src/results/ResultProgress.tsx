import { useId } from "react";

import styles from "./ResultLayout.module.scss";

export const ResultProgress = ({ label, total, value }: { label: string; total: number; value: number }) => {
  const id = useId();
  const maximum = Math.max(1, total);
  const completed = Math.max(0, Math.min(value, total));
  const ratio = completed / maximum;

  return (
    <div className={styles.progress}>
      <output id={id}>{label}</output>
      <span>
        <progress aria-labelledby={id} max={maximum} value={completed} />
        <span aria-hidden style={{ transform: `scaleX(${ratio})` }} />
      </span>
    </div>
  );
};
