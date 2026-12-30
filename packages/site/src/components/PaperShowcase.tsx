import { Check } from "lucide-react";

import { t } from "../locales";
import styles from "./PaperShowcase.module.scss";
import { Section } from "./Section";

const cards = [`projects`, `media`] as const;

export const PaperShowcase = () => (
  <Section id="showcase" lead={t(`showcase.lead`)} title={t(`showcase.title`)}>
    <div className={styles.grid}>
      {cards.map(key => (
        <article className={styles.card} key={key}>
          <div className={styles.imageWrap}>
            <img alt="" className={styles.image} height="900" src={`/assets/showcase.svg#${key}`} width="1200" />
          </div>
          <div className={styles.body}>
            <h3 className={styles.title}>{t(`showcase.${key}.title`)}</h3>
            <p className={styles.lead}>{t(`showcase.${key}.lead`)}</p>
            <ul className={styles.points}>
              {([`p1`, `p2`, `p3`] as const).map(point => (
                <li key={point}>
                  <span className={styles.check}>
                    <Check size={11} strokeWidth={3} />
                  </span>
                  {t(`showcase.${key}.${point}`)}
                </li>
              ))}
            </ul>
          </div>
        </article>
      ))}
    </div>
  </Section>
);
