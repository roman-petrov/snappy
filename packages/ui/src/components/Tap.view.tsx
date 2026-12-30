import { Dom } from "@snappy/browser";
import { _ } from "@snappy/core";
import { createPortal } from "react-dom";

import type { useTapState } from "./Tap.state";

import styles from "./Tap.module.scss";

export type TapViewProps = ReturnType<typeof useTapState>;

export const TapView = ({
  ariaChecked,
  ariaControls,
  ariaCurrent,
  ariaExpanded,
  ariaHidden,
  ariaKeyShortcuts,
  ariaLabel,
  ariaLabelledBy,
  ariaPressed,
  buttonOnClick,
  buttonRef,
  children,
  cn,
  customTip,
  disabled,
  hint,
  linkHref,
  linkRelationship,
  linkTarget,
  onLinkClick,
  pointerDown,
  renderAsLink,
  role,
  submit,
  tabIndex,
  tag,
  tip,
  title,
}: TapViewProps) => {
  const common = {
    ...Dom.tag(tag),
    "aria-checked": ariaChecked,
    "aria-controls": ariaControls,
    "aria-current": ariaCurrent,
    "aria-expanded": ariaExpanded,
    "aria-hidden": ariaHidden,
    "aria-keyshortcuts": ariaKeyShortcuts,
    "aria-label": ariaLabel ?? (customTip ? tip : undefined),
    "aria-labelledby": ariaLabelledBy,
    "aria-pressed": ariaPressed,
    "children": customTip ? (
      <>
        {children}
        <span hidden ref={hint.control} />
        {hint.visible
          ? createPortal(
              <span aria-hidden className={styles.hint} ref={hint.position}>
                {tip}
              </span>,
              document.body,
            )
          : undefined}
      </>
    ) : (
      children
    ),
    "className": _.cn(styles.root, cn),
    "data-tip": customTip ? tip : undefined,
    "onPointerDown": pointerDown,
    role,
    tabIndex,
    title,
  };

  if (renderAsLink && linkHref !== undefined) {
    return (
      <a
        {...common}
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? `true` : undefined}
        href={disabled ? undefined : linkHref}
        onClick={disabled ? undefined : onLinkClick}
        rel={linkRelationship}
        role={disabled ? `link` : role}
        target={linkTarget}
        title={title}
      />
    );
  }

  return (
    <button
      {...common}
      disabled={disabled}
      onClick={buttonOnClick}
      ref={buttonRef}
      type={submit ? `submit` : `button`}
    />
  );
};
