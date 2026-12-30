import { Language, Tap } from "@snappy/ui";
import { WorkspaceExamples } from "@snappy/workspace-examples";
import { ArrowUpRight } from "lucide-react";

import type { useConceptState } from "./Concept.state";

import { t } from "../locales";
import styles from "./Concept.module.scss";
import { Flight } from "./Flight";
import { WorkspaceExampleHref } from "./WorkspaceExampleHref";

export type ConceptViewProps = ReturnType<typeof useConceptState>;

export const ConceptView = ({ scene, scenes, setScene }: ConceptViewProps) => (
  <section className={styles.root} id="how">
    <div>
      <h2>{t(`concept.title`)}</h2>
      <fieldset aria-label={t(`hero.examples`)}>
        {scenes.map(({ Icon, id }) => (
          <Tap ariaPressed={id === scene} key={id} onClick={() => setScene(id)}>
            <Icon aria-hidden size={21} />
            {WorkspaceExamples.label(`flight-${id}`, Language.locale())}
          </Tap>
        ))}
      </fieldset>
      <Tap link={{ href: WorkspaceExampleHref(`flight-${scene}`) }}>
        {t(`hero.try`)} <ArrowUpRight aria-hidden size={20} />
      </Tap>
    </div>
    <figure>
      <Flight scene={scene} />
      <figcaption aria-live="polite">{t(`hero.${scene}`)}</figcaption>
    </figure>
  </section>
);
