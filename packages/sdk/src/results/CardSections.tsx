import type { z } from "zod";

import type { shortlist } from "./Results";

import styles from "./ResultLayout.module.scss";

type Sections = NonNullable<z.infer<typeof shortlist>[`items`][number][`sections`]>;

export const CardSections = ({ sections }: { sections: Sections }) => (
  <div className={styles.cardSections}>
    {sections.map(({ items, layout, title }) => {
      const List = layout === `steps` ? `ol` : `ul`;

      return (
        <section key={title}>
          <h5>{title}</h5>
          {layout === `text` ? (
            items.map(item => <p key={item}>{item}</p>)
          ) : (
            <List>
              {items.map(item => (
                <li key={item}>{item}</li>
              ))}
            </List>
          )}
        </section>
      );
    })}
  </div>
);
