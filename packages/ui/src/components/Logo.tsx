import { Platform } from "@snappy/platform";

import styles from "./Logo.module.scss";

export type LogoProps = { title?: string };

export const Logo = ({ title }: LogoProps = {}) => {
  const content = (
    <span className={styles.logoText}>
      snappy<span className={styles.logoDot}>.</span>
    </span>
  );

  return Platform() === `native` ? (
    <span className={styles.logo} title={title}>
      {content}
    </span>
  ) : (
    <a className={styles.logo} href="/" title={title}>
      {content}
    </a>
  );
};
