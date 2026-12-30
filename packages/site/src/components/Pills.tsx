import type { WorkspaceExampleId } from "@snappy/workspace-examples";

import { Icon, Tap, Text } from "@snappy/ui";
import { ArrowUpRight } from "lucide-react";

import styles from "./Pills.module.scss";
import { WorkspaceExampleHref } from "./WorkspaceExampleHref";

export type PillsProps = { items: Pill[] };

type Pill = { example: WorkspaceExampleId; icon: Icon; label: string };

export const Pills = ({ items }: PillsProps) => (
  <ul className={styles.pills}>
    {items.map(({ example, icon, label }) => (
      <li key={example}>
        <Tap cn={styles.pill} link={{ href: WorkspaceExampleHref(example) }}>
          <Icon icon={icon} size="sm" />
          <Text text={label} typography="bodySm" />
          <ArrowUpRight aria-hidden size={16} />
        </Tap>
      </li>
    ))}
  </ul>
);
