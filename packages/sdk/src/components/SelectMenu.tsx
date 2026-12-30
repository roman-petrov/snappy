import type { CSSProperties, KeyboardEvent, RefObject, SyntheticEvent } from "react";

import { Tap } from "@snappy/ui";
import { Check, X } from "lucide-react";
import { createPortal } from "react-dom";

import type { SelectGroup } from "./Select";

import { tUi } from "../Locales";
import { SelectAria } from "./SelectAria";
import styles from "./SelectMenu.module.scss";

export type SelectMenuPhase = `closing` | `open` | `opening`;

export type SelectMenuProps = {
  activeDescendant?: string;
  activeId: string;
  ariaLabel: string;
  groups: readonly SelectGroup[];
  listId: string;
  menuRef: RefObject<HTMLDialogElement | null>;
  mobile: boolean;
  onCancel: (event: SyntheticEvent<HTMLDialogElement>) => void;
  onClose: () => void;
  onHighlight: (id: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLDialogElement>) => void;
  onPick: (id: string) => void;
  openUp: boolean;
  optionDomId: (id: string) => string;
  panelStyle?: CSSProperties;
  phase: SelectMenuPhase;
  ready: boolean;
  value: string;
};

export const SelectMenu = ({
  activeDescendant,
  activeId,
  ariaLabel,
  groups,
  listId,
  menuRef,
  mobile,
  onCancel,
  onClose,
  onHighlight,
  onKeyDown,
  onPick,
  openUp,
  optionDomId,
  panelStyle,
  phase,
  ready,
  value,
}: SelectMenuProps) => {
  if (typeof document === `undefined`) {
    return undefined;
  }

  return createPortal(
    <div className={styles.layer} data-mobile={mobile || undefined} data-phase={phase} data-ready={ready || undefined}>
      {mobile ? (
        <Tap ariaHidden cn={styles.scrim} onClick={onClose} tabIndex={-1}>
          {undefined}
        </Tap>
      ) : undefined}
      <dialog
        aria-label={ariaLabel}
        aria-modal={mobile || undefined}
        className={styles.panel}
        data-mobile={mobile || undefined}
        data-open-up={openUp || undefined}
        onCancel={onCancel}
        onKeyDown={onKeyDown}
        open
        ref={menuRef}
        style={panelStyle}
        tabIndex={-1}
      >
        {mobile ? (
          <div className={styles.header}>
            <span className={styles.title}>{ariaLabel}</span>
            <Tap ariaLabel={tUi(`close`)} cn={styles.close} onClick={onClose}>
              <X aria-hidden size={16} />
            </Tap>
          </div>
        ) : undefined}
        {groups.length === 0 ? <p className={styles.empty}>{tUi(`noOptions`)}</p> : undefined}
        {groups.length === 0 ? undefined : (
          <div
            {...SelectAria.list}
            aria-activedescendant={activeDescendant}
            aria-label={ariaLabel}
            className={styles.list}
            id={listId}
            tabIndex={-1}
          >
            {groups.map((group, groupIndex) => {
              const options = group.options.map(option => {
                const selected = option.id === value;
                const active = option.id === activeId;
                const disabled = option.disabled === true;

                return (
                  <button
                    {...SelectAria.option(selected)}
                    className={styles.option}
                    data-active={active || undefined}
                    disabled={disabled}
                    id={optionDomId(option.id)}
                    key={option.id}
                    onClick={() => (disabled ? undefined : onPick(option.id))}
                    onFocus={() => (disabled ? undefined : onHighlight(option.id))}
                    onMouseEnter={() => (disabled ? undefined : onHighlight(option.id))}
                    tabIndex={mobile && active ? 0 : -1}
                    type="button"
                    value={option.id}
                  >
                    <span>
                      {option.label}
                      {option.description === undefined || option.description === `` ? undefined : (
                        <small>{option.description}</small>
                      )}
                    </span>
                    {selected ? <Check aria-hidden size={17} /> : undefined}
                  </button>
                );
              });

              return group.label === undefined ? (
                options
              ) : (
                <fieldset aria-label={group.label} key={group.label ?? `group-${groupIndex}`}>
                  <legend>{group.label}</legend>
                  {options}
                </fieldset>
              );
            })}
          </div>
        )}
      </dialog>
    </div>,
    document.body,
  );
};
