import { AudioLines, Image, ListTodo, Palette, PenLine, ScanText } from "lucide-react";

import { t } from "../locales";
import styles from "./Capabilities.module.scss";
import { Section } from "./Section";
import { Tile } from "./Tile";

export const Capabilities = () => (
  <Section id="can" lead={t(`capabilities.lead`)} title={t(`capabilities.title`)}>
    <div className={styles.grid}>
      {(
        [
          { icon: Palette, key: `capabilities.images` },
          { icon: Image, key: `capabilities.photo` },
          { icon: ScanText, key: `capabilities.recognize` },
          { icon: AudioLines, key: `capabilities.audio` },
          { icon: PenLine, key: `capabilities.text` },
          { icon: ListTodo, key: `capabilities.plan` },
        ] as const
      ).map(({ icon, key }) => (
        <Tile description={t(`${key}.desc`)} icon={icon} key={key} title={t(`${key}.title`)} />
      ))}
    </div>
  </Section>
);
