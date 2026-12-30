import { Text } from "@snappy/ui";

import styles from "./Steps.module.scss";

export type StepsProps = { items: string[] };

export const Steps = ({ items }: StepsProps) => (
  <ol className={styles.steps}>
    {items.map((item, index) => (
      <li key={item}>
        <span className={styles.marker}>
          <Text text={String(index + 1)} typography="captionBold" />
        </span>
        <Text text={item} typography="body" />
      </li>
    ))}
  </ol>
);
