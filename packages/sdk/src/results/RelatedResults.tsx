import { Tap } from "@snappy/ui";
import { ArrowUpRight } from "lucide-react";

import styles from "./ResultLayout.module.scss";

export const RelatedResults = ({
  items,
  label,
  onOpen,
}: {
  items: readonly { id: string; title: string }[];
  label: string;
  onOpen: (id: string) => void;
}) => (
  <section className={styles.related}>
    <h3>{label}</h3>
    {items.map(item => (
      <Tap cn={styles.child} key={item.id} onClick={() => onOpen(item.id)}>
        {item.title}
        <ArrowUpRight aria-hidden size={16} />
      </Tap>
    ))}
  </section>
);
