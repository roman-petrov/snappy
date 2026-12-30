import { ChevronDown } from "lucide-react";

import type { useSelectState } from "./Select.state";

import styles from "./Select.module.scss";
import { SelectAria } from "./SelectAria";
import { SelectMenu } from "./SelectMenu";

export type SelectViewProps = ReturnType<typeof useSelectState>;

export const SelectView = ({
  ariaLabel,
  baseId,
  cn,
  disabled,
  expanded,
  icon,
  listId,
  menu,
  onTriggerKey,
  toggle,
  triggerLabel,
  triggerRef,
  variant,
}: SelectViewProps) => (
  <div
    className={cn}
    data-icon={icon !== undefined || undefined}
    data-open={expanded || undefined}
    data-sdk-select={variant}
  >
    {icon === undefined ? undefined : <span className={styles.icon}>{icon}</span>}
    <button
      {...SelectAria.trigger(expanded ? menu?.activeDescendant : undefined)}
      aria-controls={expanded ? listId : undefined}
      aria-describedby={`${baseId}-value`}
      aria-expanded={expanded}
      aria-haspopup="listbox"
      aria-label={ariaLabel}
      className={styles.trigger}
      disabled={disabled}
      id={baseId}
      onClick={toggle}
      onKeyDown={onTriggerKey}
      ref={triggerRef}
      type="button"
      value={triggerLabel}
    >
      <span className={styles.triggerValue} id={`${baseId}-value`}>
        {triggerLabel}
      </span>
      <span className={styles.chevron}>
        <ChevronDown aria-hidden size={12} />
      </span>
    </button>
    {menu === undefined ? undefined : <SelectMenu {...menu} />}
  </div>
);
