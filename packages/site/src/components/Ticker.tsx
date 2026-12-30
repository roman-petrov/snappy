import { Tap } from "@snappy/ui";
import { CodeXml, FileCheck2, FolderOpen, Images, PenLine, Search } from "lucide-react";

import { t } from "../locales";
import styles from "./Ticker.module.scss";

const links = [
  [CodeXml, `code`, `showcase`],
  [FileCheck2, `review`, `how`],
  [FolderOpen, `local`, `showcase`],
  [Images, `cards`, `tasks`],
  [Search, `search`, `can`],
  [PenLine, `text`, `can`],
] as const;

export const Ticker = () => (
  <nav aria-label={t(`nav.can`)} className={styles.track}>
    {links.map(([Icon, key, id]) => (
      <Tap key={key} link={`#${id}`}>
        <Icon aria-hidden size={23} />
        {t(`ticker.${key}`)}
      </Tap>
    ))}
  </nav>
);
