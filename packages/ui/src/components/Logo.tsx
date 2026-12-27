import { Platform } from "@snappy/platform";

import styles from "./Logo.module.scss";
import { Text } from "./Text";

export type LogoProps = { title?: string };

export const Logo = ({ title }: LogoProps = {}) => {
  const content = (
    <>
      <img alt="" className={styles.logoIcon} src="favicon.svg" />
      <Text cn={styles.logoText} color="primary" text="Snappy" />
    </>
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
