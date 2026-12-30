import type { ReactNode } from "react";

import { Check } from "lucide-react";

import { t } from "../../../core";
import { SettingsCardRow } from "./SettingsCardRow";
import styles from "./SettingsOptionRows.module.scss";

export type SettingsOption<T extends string | undefined> = { icon?: ReactNode; label: string; value: T };

export type SettingsOptionRowsProps<T extends string | undefined> = {
  options: readonly SettingsOption<T>[];
  select: (value: T) => void;
  value: T;
};

export const SettingsOptionRows = <T extends string | undefined>({
  options,
  select,
  value,
}: SettingsOptionRowsProps<T>) =>
  options.map(opt => (
    <SettingsCardRow
      ariaPressed={value === opt.value}
      icon={opt.icon}
      key={opt.value ?? `none`}
      onClick={() => select(opt.value)}
      right={
        value === opt.value ? (
          <>
            <span className={styles.check}>
              <Check size={15} />
            </span>
            <span className={styles.srOnly}>{t(`common.selected`)}</span>
          </>
        ) : undefined
      }
      selected={value === opt.value}
      text={opt.label}
    />
  ));
