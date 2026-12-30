import { Tap } from "@snappy/ui";

import { tUi } from "../../Locales";
import { safeFileName } from "../TaskViews.helpers";
import styles from "../TaskViews.module.scss";

export const MediaLinks = ({ title, url }: { title: string; url: string }) => (
  <span className={styles.artifactActions}>
    <Tap cn={styles.action} link={{ href: url, rel: `noreferrer`, target: `_blank` }}>
      {tUi(`openPreview`)}
    </Tap>
    <a className={styles.action} download={safeFileName(title === `` ? `file` : title)} href={url}>
      {tUi(`download`)}
    </a>
  </span>
);
