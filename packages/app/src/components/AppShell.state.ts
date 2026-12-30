/* eslint-disable functional/no-expression-statements */
import { useRouterGo, useRouterHref } from "@snappy/app-router";
import { _, Store } from "@snappy/core";
import { useStore } from "@snappy/store";
import { FolderKanban, LayoutGrid, Settings2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import type { AppShellProps } from "./AppShell";

const compactKey = `snappy:compact-navigation`;
const $compact = Store(_.attempt(() => localStorage.getItem(compactKey)) === `true`);
const keyboardThreshold = 80;
const desktopQuery = `(min-width: 901px)`;
const workspaceHash = (path: string) => (path === `/#projects` || path === `/#composer` ? path.slice(1) : undefined);
const trimPath = (path: string) => (path.length > 1 && path.endsWith(`/`) ? path.slice(0, -1) : path);

const replaceHash = (hash: string) => {
  const next = `${window.location.pathname}${window.location.search}${hash}`;
  const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (current !== next) {
    window.history.replaceState(window.history.state, ``, next);
  }

  window.dispatchEvent(new Event(`hashchange`));
};

const scrollWorkspaceStart = (main: HTMLDivElement | null) => {
  if (!(main instanceof HTMLElement)) {
    return;
  }

  main.scrollTop = 0;
  for (const node of main.querySelectorAll(`*`)) {
    if (node instanceof HTMLElement) {
      node.scrollTop = 0;
    }
  }
};

const navigation = [
  { icon: LayoutGrid, id: `works`, path: `/` },
  { icon: FolderKanban, id: `projects`, path: `/#projects` },
] as const;

const settingsNavigation = { icon: Settings2, id: `settings`, path: `/settings` } as const;

export const useAppShellState = ({ active, showMobileNav = true, ...rest }: AppShellProps) => {
  const go = useRouterGo();
  const href = useRouterHref();
  const [compact, setCompact] = useStore($compact);

  const toggleCompact = () => {
    setCompact(!compact);
    _.attempt(() => localStorage.setItem(compactKey, String(!compact)));
  };

  const [keyboardInset, setKeyboardInset] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktop, setDesktop] = useState(() => window.matchMedia(desktopQuery).matches);
  const instanceId = useId();
  const mainId = `main-content-${instanceId}`;
  const sidebarId = `app-sidebar-${instanceId}`;
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);
  const navTicket = useRef(0);
  const drawer = !desktop && !showMobileNav;
  const sidebarVisible = desktop || sidebarOpen;
  const showTopbar = drawer || rest.title !== undefined || rest.trailing !== undefined;

  useEffect(() => {
    const viewport = window.visualViewport ?? undefined;
    if (viewport === undefined) {
      return undefined;
    }
    const sync = () => {
      const inset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      setKeyboardInset(inset > keyboardThreshold ? inset : 0);
    };
    window.addEventListener(`resize`, sync);
    viewport.addEventListener(`resize`, sync);
    viewport.addEventListener(`scroll`, sync);
    sync();

    return () => {
      window.removeEventListener(`resize`, sync);
      viewport.removeEventListener(`resize`, sync);
      viewport.removeEventListener(`scroll`, sync);
    };
  }, []);

  const atWorkspaceHome = () =>
    trimPath(window.location.pathname) === trimPath(new URL(href(`/`), window.location.href).pathname);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);

    const sync = () => {
      setDesktop(media.matches);
      if (media.matches) {
        setSidebarOpen(false);
      }
    };

    sync();
    media.addEventListener(`change`, sync);

    return () => {
      media.removeEventListener(`change`, sync);
    };
  }, []);

  useEffect(() => {
    if (!sidebarOpen || desktop) {
      return undefined;
    }
    const sidebar = sidebarRef.current;
    const focusable = sidebar === null ? [] : [...sidebar.querySelectorAll<HTMLElement>(`button`)];
    const [opened] = focusable;
    opened?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === `Escape`) {
        setSidebarOpen(false);
        menuButtonRef.current?.focus();

        return;
      }
      if (event.key !== `Tab` || focusable.length === 0) {
        return;
      }
      const [first] = focusable;
      const last = focusable.at(-1);
      if (first === undefined || last === undefined) {
        return;
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener(`keydown`, onKeyDown);

    return () => {
      window.removeEventListener(`keydown`, onKeyDown);
    };
  }, [desktop, sidebarOpen]);

  const closeSidebar = () => {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  };

  const openSidebar = () => {
    setSidebarOpen(true);
  };

  const open = (path: string) => {
    const ticket = navTicket.current + 1;
    navTicket.current = ticket;
    setSidebarOpen(false);
    const hash = workspaceHash(path);

    void (async () => {
      if (hash !== undefined) {
        await go(`/`);
        if (navTicket.current !== ticket || !atWorkspaceHome()) {
          return;
        }
        replaceHash(hash);

        return;
      }

      await go(path);
      if (navTicket.current !== ticket) {
        return;
      }
      if (path === `/` && atWorkspaceHome()) {
        replaceHash(``);
        scrollWorkspaceStart(document.querySelector<HTMLDivElement>(`[data-app-main]:not([inert], [inert] *)`));
      }
    })();
  };

  const linkProps = (item: (typeof navigation)[number] | typeof settingsNavigation) => ({
    ...item,
    current: active === item.id ? (`page` as const) : undefined,
    open: () => open(item.path),
  });

  const tabs = navigation.map(linkProps);
  const settingsTab = linkProps(settingsNavigation);

  return {
    ...rest,
    closeSidebar,
    compact: compact && desktop,
    desktop,
    drawer,
    keyboardInset: active === `works` ? keyboardInset : 0,
    mainId,
    menuButtonRef,
    open,
    openSidebar,
    settingsTab,
    showMobileNav,
    showTopbar,
    sidebarId,
    sidebarOpen,
    sidebarRef,
    sidebarVisible,
    tabs,
    toggleCompact,
  };
};
