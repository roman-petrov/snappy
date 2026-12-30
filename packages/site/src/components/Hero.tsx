import { ArrowUpRight, Download } from "lucide-react";

import { AppTags } from "../AppTags";
import { t } from "../locales";
import styles from "./Hero.module.scss";
import { PaperButton } from "./PaperButton";

export const Hero = () => (
  <section className={styles.hero}>
    <div className={styles.copy}>
      <p className={styles.note}>{t(`hero.note`)}</p>
      <h1 className={styles.title}>
        {t(`hero.title`)
          .split(`\n`)
          .map((line, index) => (
            <span className={index === 0 ? styles.titleLine : styles.titleAccent} key={line}>
              {line}
              {index === 1 ? (
                <svg aria-hidden preserveAspectRatio="none" viewBox="0 0 420 18">
                  <path d="M2 12Q128 -6 407 6Q428 8 411 12Q167 7 8 18Z" fill="currentColor" />
                </svg>
              ) : undefined}
            </span>
          ))}
      </h1>

      <p className={styles.lead}>{t(`hero.lead`)}</p>
      <div className={styles.actions}>
        <PaperButton
          icon={ArrowUpRight}
          large
          link={{ href: `/app` }}
          tag={AppTags.site.cta.start}
          text={t(`hero.cta`)}
        />
        <PaperButton
          icon={Download}
          large
          link={{ href: `/download/snappy.apk` }}
          tag={AppTags.site.download.android.click}
          text={t(`hero.android`)}
          variant="paper"
        />
      </div>
    </div>

    <div className={styles.visual}>
      <img alt="" fetchPriority="high" height="1254" src="/assets/instant.webp" width="1254" />
      <svg aria-hidden fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="5" viewBox="0 0 74 76">
        <path d="M6 56l33 7M20 19l31 31M56 5l6 31" />
      </svg>
    </div>
  </section>
);
