import { Tap, Text } from "@snappy/ui";

import type { StudioArchiveState } from "./StudioArchive.state";

import { t } from "../../../core";
import { Routes } from "../../../Routes";
import styles from "./StudioPages.module.scss";

export type StudioArchiveViewProps = StudioArchiveState;

export const StudioArchiveView = ({ groups }: StudioArchiveViewProps) => (
  <div className={styles.pageNarrow}>
    <div className={styles.pageIntro}>
      <span className={styles.eyebrow}>Архив Snappy</span>
      <h1 className={styles.pageTitle}>Старые пресеты</h1>
      <p className={styles.pageLead}>
        Они остались доступны по прямым ссылкам, но больше не являются основным интерфейсом. Мы не переносили их в
        Studio: новые задачи решаются через единый Composer и шесть сценариев.
      </p>
    </div>

    <div className={styles.note}>
      Эти пресеты — архивная версия. Для новых задач используйте Studio: она сама определит сценарий, соберёт
      интерактивный канвас и предложит экспорт.
    </div>

    <Tap cn={styles.archiveCard} link={Routes.studio.legacy}>
      <span className={styles.archiveEmoji}>📚</span>
      <Text cn={styles.archiveTitle} text="Старая витрина Snappy" />
      <Text cn={styles.archiveDesc} text="Открыть архивный каталог пресетов в прежнем виде" />
    </Tap>

    {groups.map(group => (
      <section className={styles.card} key={group.id}>
        <div className={styles.cardHead}>
          <h2 className={styles.cardTitle}>{t(`snappy.presets.groups.${group.id}`)}</h2>
          <span className={styles.itemSub}>{group.items.length}</span>
        </div>
        <div className={styles.archiveGrid}>
          {group.items.map(preset => (
            <Tap cn={styles.archiveCard} key={preset.id} link={Routes.snappy.preset.hub({ presetId: preset.id })}>
              <span className={styles.archiveEmoji}>{preset.emoji}</span>
              <Text cn={styles.archiveTitle} text={preset.title} />
              <Text cn={styles.archiveDesc} text={preset.description} />
            </Tap>
          ))}
        </div>
      </section>
    ))}
  </div>
);
