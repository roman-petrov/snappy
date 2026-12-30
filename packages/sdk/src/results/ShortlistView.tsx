import type { z } from "zod";

import { Button, Language, Tap } from "@snappy/ui";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleAlert,
  Film,
  ListFilter,
  MapPin,
  Package,
  Star,
  Tv,
  Utensils,
  X,
} from "lucide-react";
import { useRef } from "react";

import type { shortlist } from "./Results";

import { CardSections } from "./CardSections";
import { tUi } from "./Locales";
import { ResultHeader } from "./ResultHeader";
import styles from "./ResultLayout.module.scss";
import { useShortlistState } from "./Shortlist.state";

const categories = { book: BookOpen, film: Film, place: MapPin, product: Package, recipe: Utensils, series: Tv };

type Pick = z.infer<typeof shortlist>[`items`][number];

const PickCard = ({
  category,
  facts,
  fit,
  onSelect,
  open,
  panelId,
  rating,
  sections,
  subtitle,
  tags,
  title,
  tradeoff,
  url,
}: Pick & { onSelect: (button: HTMLButtonElement | null) => void; open: boolean; panelId: string }) => {
  const Icon = category === undefined ? ListFilter : categories[category];
  const score = rating === undefined ? undefined : new Intl.NumberFormat(Language.locale()).format(rating.value);
  const trigger = useRef<HTMLButtonElement>(null);
  const details = tUi(category === `recipe` ? `recipeDetails` : `cardDetails`);

  return (
    <li className={styles.pick} data-category={category} data-selected={open}>
      <div className={styles.pickHeading}>
        <span aria-hidden className={styles.mark}>
          <Icon size={20} />
        </span>
        <div>
          <h3>{title}</h3>
          {subtitle === undefined ? undefined : <p>{subtitle}</p>}
        </div>
        {rating === undefined ? undefined : (
          <Tap cn={styles.rating} link={{ href: rating.url, rel: `noopener noreferrer`, target: `_blank` }}>
            <Star aria-hidden size={15} />
            <span>
              <strong>
                {score}/{rating.scale}
              </strong>
              <small>{rating.source}</small>
            </span>
          </Tap>
        )}
      </div>
      {facts === undefined || facts.length === 0 ? undefined : (
        <dl className={styles.facts}>
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {tags === undefined || tags.length === 0 ? undefined : (
        <ul className={styles.tags}>
          {tags.map(tag => (
            <li key={tag}>{tag}</li>
          ))}
        </ul>
      )}
      <div className={styles.notes}>
        <div className={styles.fit}>
          <Check aria-hidden size={17} />
          <div>
            <strong>{tUi(`fit`)}</strong>
            <p>{fit}</p>
          </div>
        </div>
        {tradeoff === undefined ? undefined : (
          <div className={styles.tradeoff}>
            <CircleAlert aria-hidden size={17} />
            <div>
              <strong>{tUi(`tradeoff`)}</strong>
              <p>{tradeoff}</p>
            </div>
          </div>
        )}
      </div>
      {sections === undefined || sections.length === 0 ? undefined : (
        <Tap
          ariaControls={panelId}
          ariaExpanded={open}
          ariaLabel={tUi(`detailsFor`, { details, title })}
          buttonRef={trigger}
          cn={styles.sectionToggle}
          onClick={() => onSelect(trigger.current)}
        >
          {details} <ChevronDown aria-hidden size={16} />
        </Tap>
      )}
      {url === undefined ? undefined : (
        <Tap cn={styles.source} link={{ href: url, rel: `noopener noreferrer`, target: `_blank` }}>
          {tUi(`source`)} <span>{new URL(url).hostname}</span>
          <ArrowUpRight aria-hidden size={16} />
        </Tap>
      )}
    </li>
  );
};

export const ShortlistView = ({ items, nested, summary, title }: z.infer<typeof shortlist> & { nested?: boolean }) => {
  const { close, panelHeading, panelId, select, selected } = useShortlistState();
  const active = selected === undefined ? undefined : items[selected];

  return (
    <section className={styles.result} data-result="picks">
      <ResultHeader
        icon={ListFilter}
        meta={tUi(`options`, { count: items.length })}
        nested={nested}
        summary={summary}
        title={title}
      />
      <ol className={styles.picks}>
        {items.map((item, index) => (
          <PickCard
            key={item.title}
            onSelect={button => select(index, button)}
            open={index === selected}
            panelId={panelId}
            {...item}
          />
        ))}
      </ol>
      <div hidden={active?.sections === undefined} id={panelId}>
        {active?.sections === undefined ? undefined : (
          <div className={styles.details}>
            <div className={styles.detailsHeading}>
              <h4 ref={panelHeading} tabIndex={-1}>
                {active.title}
              </h4>
              <Button icon={X} onClick={close} text={tUi(`closeDetails`)} type="ghost" />
            </div>
            <CardSections sections={active.sections} />
          </div>
        )}
      </div>
    </section>
  );
};
