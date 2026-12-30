/* eslint-disable functional/no-expression-statements */
import { MediaQuery } from "@snappy/browser";
import { type KeyboardEvent, useSyncExternalStore } from "react";

import type { TaskSheetProps } from "./TaskSheet";

const compactQuery = `(max-width: 900px)`;
const subscribe = (notify: () => void) => MediaQuery.subscribe(compactQuery, notify);
const compact = () => MediaQuery.matches(compactQuery);

const containFocus = (event: KeyboardEvent<HTMLElement>, close: () => void) => {
  if (event.defaultPrevented || event.currentTarget.querySelector(`dialog[open]`) !== null) {
    return;
  }
  if (event.key === `Escape`) {
    event.preventDefault();
    close();

    return;
  }
  if (event.key !== `Tab`) {
    return;
  }
  const items = [
    ...event.currentTarget.querySelectorAll<HTMLElement>(
      `button:enabled,a[href],input:enabled,textarea:enabled,[tabindex]`,
    ),
  ].filter(item => item.tabIndex >= 0 && item.getClientRects().length > 0 && item.closest(`[inert]`) === null);

  const first = items.at(0);
  const last = items.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first?.focus();
  }
};

export const useTaskSheetState = (props: TaskSheetProps) => {
  const modal = useSyncExternalStore(subscribe, compact);

  return {
    ...props,
    modal,
    onKeyDown: modal ? (event: KeyboardEvent<HTMLElement>) => containFocus(event, props.onClose) : undefined,
  };
};
