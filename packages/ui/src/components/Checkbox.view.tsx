import { _ } from "@snappy/core";
import { Check } from "lucide-react";

import type { useCheckboxState } from "./Checkbox.state";

import { $ } from "../$";
import styles from "./Checkbox.module.scss";
import { Icon } from "./Icon";
import { Tap } from "./Tap";

export type CheckboxViewProps = ReturnType<typeof useCheckboxState>;

export const CheckboxView = ({ checked, children, cn, disabled, labelId, onActivate, tapProps }: CheckboxViewProps) => (
  <label className={_.cn(styles.root, cn)}>
    <Tap {...tapProps} cn={styles.control} onClick={onActivate}>
      <span aria-hidden className={_.cn(styles.box, checked && styles.checked)} data-disabled={disabled || undefined}>
        <Icon cn={styles.icon} icon={Check} size="sm" />
      </span>
    </Tap>
    {children === undefined ? undefined : (
      <span className={_.cn($.typography(`caption`), styles.label)} id={labelId}>
        {children}
      </span>
    )}
  </label>
);
