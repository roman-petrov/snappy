import { Tap, type TapProps } from "@snappy/ui";

import styles from "./SiteHeaderMenuLink.module.scss";

export type SiteHeaderMenuLinkProps = Required<Pick<TapProps, `link`>> & { text: string };

export const SiteHeaderMenuLink = ({ link, text }: SiteHeaderMenuLinkProps) => (
  <Tap cn={styles.root} link={link}>
    {text}
  </Tap>
);
