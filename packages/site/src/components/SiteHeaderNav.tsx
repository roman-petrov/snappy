import type { MouseEventHandler } from "react";

import { Tap } from "@snappy/ui";

import { t } from "../locales";
import styles from "./SiteHeaderNav.module.scss";

export type SiteHeaderNavProps = { followSection: MouseEventHandler<HTMLElement>; links: readonly string[] };

export const SiteHeaderNav = ({ followSection, links }: SiteHeaderNavProps) => (
  <nav className={styles.root} onClickCapture={followSection}>
    {links.map(key => (
      <Tap cn={styles.link} key={key} link={{ href: `/#${key}` }}>
        {t(`nav.${key}`)}
      </Tap>
    ))}
  </nav>
);
