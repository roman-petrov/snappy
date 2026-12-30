import { Dom } from "@snappy/browser";
import { type MouseEventHandler, useCallback, useEffect, useRef, useState } from "react";

const menuId = `site-header-menu`;

const focusable = (root: HTMLElement | undefined) => {
  if (root === undefined) {
    return [];
  }

  return [...root.querySelectorAll<HTMLElement>(`a[href], button:not([disabled])`)].filter(
    element => element.tabIndex >= 0,
  );
};

export const useSiteHeaderState = () => {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLSpanElement | null>(null);
  const followingSection = useRef(false);
  const panelRef = useRef<HTMLDialogElement | null>(null);
  const openMenu = () => setOpen(true);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const { body } = document;
    const previousOverflow = body.style.overflow;
    const menuButton = menuButtonRef.current;
    body.style.overflow = `hidden`;
    focusable(panelRef.current ?? undefined)
      .at(0)
      ?.focus();

    const unsubscribe = Dom.subscribe(window, `keydown`, event => {
      if (event.key === `Escape`) {
        close();

        return;
      }
      if (event.key !== `Tab`) {
        return;
      }

      const items = focusable(panelRef.current ?? undefined);
      const [first] = items;
      const last = items.at(-1);
      if (first === undefined || last === undefined) {
        return;
      }

      const { activeElement } = document;
      const inside = panelRef.current?.contains(activeElement) === true;
      if (event.shiftKey && (activeElement === first || !inside)) {
        event.preventDefault();
        last.focus();

        return;
      }
      if (!event.shiftKey && (activeElement === last || !inside)) {
        event.preventDefault();
        first.focus();
      }
    });

    return () => {
      body.style.overflow = previousOverflow;
      unsubscribe();
      if (!followingSection.current) {
        menuButton?.querySelector(`button`)?.focus();
      }
      followingSection.current = false;
    };
  }, [close, open]);

  const followSection: MouseEventHandler<HTMLElement> = useCallback(
    event => {
      const href = Dom.closest(event.target, `a[href^="#"], a[href^="/#"]`)?.getAttribute(`href`) ?? ``;
      const hash = href.startsWith(`/#`) ? href.slice(1) : href;
      if (hash.length === 0) {
        return;
      }

      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
        return;
      }
      const section = document.querySelector<HTMLElement>(`#${CSS.escape(hash.slice(1))}`);
      if (section === null) {
        close();

        return;
      }
      event.preventDefault();
      followingSection.current = open;
      const heading = section.querySelector<HTMLElement>(`h2`) ?? section;
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      close();
      section.scrollIntoView({
        behavior: window.matchMedia(`(prefers-reduced-motion: reduce)`).matches ? `instant` : `smooth`,
      });
      window.history.replaceState(window.history.state, ``, hash);
    },
    [close, open],
  );

  return { close, followSection, menuButtonRef, menuId, open, openMenu, panelRef };
};
