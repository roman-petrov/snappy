import { Icon, Text } from "@snappy/ui";

import styles from "./Tile.module.scss";

export type TileProps = { description: string; icon: Icon; title: string };

export const Tile = ({ description, icon, title }: TileProps) => (
  <article className={styles.tile}>
    <span className={styles.icon}>
      <Icon icon={icon} size="md" />
    </span>
    <Text as="h3" text={title} typography="h3" />
    <Text as="p" cn={styles.desc} text={description} typography="bodySm" />
  </article>
);
