import type { ReactNode } from "react";

import { type Icon, Text } from "@snappy/ui";

import styles from "./HintPanel.module.scss";
import { IconBadge } from "./IconBadge";

export type HintPanelProps = { actions?: ReactNode; description: string; icon: Icon; title: string };

export const HintPanel = ({ actions, description, icon, title }: HintPanelProps) => (
  <div className={styles.hint}>
    <IconBadge icon={icon} />
    <div className={styles.body}>
      <Text as="h3" text={title} typography="h3" />
      <Text as="p" text={description} typography="bodySm" />
      {actions === undefined ? undefined : <div className={styles.links}>{actions}</div>}
    </div>
  </div>
);
