import { Icon } from "@snappy/ui";

import styles from "./IconBadge.module.scss";

export type IconBadgeProps = { icon: Icon };

export const IconBadge = ({ icon }: IconBadgeProps) => (
  <span className={styles.badge}>
    <Icon icon={icon} size="md" />
  </span>
);
