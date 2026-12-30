import type { ReactNode } from "react";

import styles from "./SettingsCards.module.scss";

export type SettingsCardsProps = { children: ReactNode; overview?: boolean; single?: boolean };

export const SettingsCards = ({ children, overview, single }: SettingsCardsProps) => (
  <div
    className={styles.cards}
    data-overview={overview === true || undefined}
    data-single={single === true || undefined}
  >
    {children}
  </div>
);
