import type { ReactNode } from "react";

import { _ } from "@snappy/core";
import { Tap, type TapProps } from "@snappy/ui";
import { ChevronRight } from "lucide-react";

import styles from "./SettingsCardRow.module.scss";
import { SettingsRow } from "./SettingsRow";

export type SettingsCardRowProps = Omit<TapProps, `ariaChecked` | `children` | `cn`> & { "aria-checked"?: boolean } & {
  bottom?: ReactNode;
  destructive?: boolean;
  icon?: ReactNode;
  right?: ReactNode;
  selected?: boolean;
  text: string;
  wrap?: boolean;
};

export const SettingsCardRow = ({
  "aria-checked": ariaChecked,
  bottom,
  destructive,
  icon,
  right,
  selected = false,
  text,
  wrap = false,
  ...tapProps
}: SettingsCardRowProps) => (
  <Tap
    {...tapProps}
    ariaChecked={ariaChecked}
    cn={_.cn(styles.item, destructive === true && styles.destructive, selected && styles.selected, wrap && styles.wrap)}
  >
    <SettingsRow
      icon={icon}
      right={
        right ??
        (tapProps.link === undefined ? undefined : (
          <span className={styles.arrow}>
            <ChevronRight aria-hidden size={16} />
          </span>
        ))
      }
    >
      <span className={styles.text}>
        <span className={styles.label}>{text}</span>
        {bottom === undefined ? undefined : <span className={styles.bottom}>{bottom}</span>}
      </span>
    </SettingsRow>
  </Tap>
);
