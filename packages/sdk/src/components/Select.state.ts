/* eslint-disable functional/no-expression-statements */
import {
  type KeyboardEvent,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import type { SelectGroup, SelectOption, SelectProps } from "./Select";
import type { SelectMenuPhase, SelectMenuProps } from "./SelectMenu";

import { PopupViewport } from "./PopupViewport";
import { SelectAria } from "./SelectAria";

const exitMs = 130;
const mobileQuery = `(max-width: 900px)`;
const popupMaxHeight = 360;
const popupMaxWidth = 360;
const popupMinWidth = 288;
const typeaheadMs = 500;

type FlatOption = SelectOption & { disabled: boolean };

type Phase = `closed` | SelectMenuPhase;

const flatten = (groups: readonly SelectGroup[]): FlatOption[] =>
  groups.flatMap(group =>
    group.options.map(option => ({
      description: option.description,
      disabled: option.disabled === true,
      id: option.id,
      label: option.label,
    })),
  );

const enabledOf = (options: readonly FlatOption[]) => options.filter(option => !option.disabled);
const { reducedMotion } = PopupViewport;
const isMobileViewport = () => PopupViewport.isMobileViewport(mobileQuery);

export const useSelectState = ({
  ariaLabel,
  cn,
  disabled = false,
  groups,
  icon,
  id,
  onChange,
  placeholder,
  value,
  variant = `ghost`,
}: SelectProps) => {
  const generatedId = useId();
  const baseId = (id ?? generatedId).replaceAll(`:`, ``);
  const listId = `${baseId}-list`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const phaseRef = useRef<Phase>(`closed`);
  const closeRef = useRef<(focusTrigger: boolean) => void>(() => undefined);
  const measureRef = useRef<() => void>(() => undefined);
  const typeaheadRef = useRef(``);
  const typeaheadTimer = useRef<number>(undefined);
  const exitTimer = useRef<number>(undefined);
  const openFrame = useRef<number>(undefined);
  const openFrameNext = useRef<number>(undefined);
  const aliveRef = useRef(true);
  const [phase, setPhase] = useState<Phase>(`closed`);
  const [activeId, setActiveId] = useState(value);
  const [mobile, setMobile] = useState(false);
  const [ready, setReady] = useState(false);

  const [placement, setPlacement] = useState<ReturnType<typeof PopupViewport.placement>>();

  const options = flatten(groups);
  const enabled = enabledOf(options);
  const selected = options.find(option => option.id === value);
  const triggerLabel = selected?.label ?? placeholder ?? ``;
  const expanded = phase === `opening` || phase === `open`;
  const mounted = phase !== `closed`;
  const optionDomId = useCallback((optionId: string) => `${listId}-${encodeURIComponent(optionId)}`, [listId]);

  const optionNode = useCallback(
    (optionId: string) => {
      const nodeId = optionDomId(optionId);
      const nodes = menuRef.current?.querySelectorAll<HTMLElement>(`[role="option"]`);

      return nodes === undefined ? undefined : [...nodes].find(node => node.id === nodeId);
    },
    [optionDomId],
  );

  const setPhaseSafe = (next: Phase) => {
    if (!aliveRef.current || typeof window === `undefined`) {
      return;
    }
    phaseRef.current = next;
    setPhase(next);
  };

  const clearExit = () => {
    if (exitTimer.current !== undefined) {
      if (typeof window !== `undefined`) {
        window.clearTimeout(exitTimer.current);
      }
      exitTimer.current = undefined;
    }
  };

  const clearOpenFrames = () => {
    if (openFrame.current !== undefined) {
      if (typeof window !== `undefined`) {
        window.cancelAnimationFrame(openFrame.current);
      }
      openFrame.current = undefined;
    }
    if (openFrameNext.current !== undefined) {
      if (typeof window !== `undefined`) {
        window.cancelAnimationFrame(openFrameNext.current);
      }
      openFrameNext.current = undefined;
    }
  };

  const restoreFocus = () => {
    triggerRef.current?.focus({ preventScroll: true });
  };

  const finishClose = useCallback((focusTrigger: boolean) => {
    clearExit();
    clearOpenFrames();
    if (!aliveRef.current || typeof window === `undefined`) {
      return;
    }
    setReady(false);
    setPhaseSafe(`closed`);
    if (focusTrigger) {
      restoreFocus();
    }
  }, []);

  const close = (focusTrigger: boolean) => {
    if (phaseRef.current === `closed` || phaseRef.current === `closing`) {
      return;
    }
    if (reducedMotion()) {
      finishClose(focusTrigger);

      return;
    }
    setPhaseSafe(`closing`);
    clearExit();
    exitTimer.current = window.setTimeout(() => {
      if (typeof window !== `undefined`) {
        finishClose(focusTrigger);
      }
    }, exitMs);
  };

  const measure = () => {
    const trigger = triggerRef.current;
    if (trigger === null || typeof window === `undefined`) {
      return;
    }
    const rect = trigger.getBoundingClientRect();
    const width = PopupViewport.clamp(rect.width, popupMinWidth, popupMaxWidth);
    setPlacement(PopupViewport.placement(rect, isMobileViewport(), width, popupMaxHeight));
  };

  closeRef.current = close;
  measureRef.current = measure;

  const open = () => {
    if (disabled) {
      return;
    }
    clearExit();
    setMobile(isMobileViewport());
    const startId = enabled.find(option => option.id === value)?.id ?? enabled[0]?.id ?? ``;
    setActiveId(startId);
    if (reducedMotion()) {
      setPhaseSafe(`open`);
      setReady(true);

      return;
    }
    setPhaseSafe(`opening`);
    clearOpenFrames();
    openFrame.current = window.requestAnimationFrame(() => {
      openFrame.current = undefined;
      if (!aliveRef.current || typeof window === `undefined`) {
        return;
      }
      openFrameNext.current = window.requestAnimationFrame(() => {
        openFrameNext.current = undefined;
        if (aliveRef.current && phaseRef.current === `opening`) {
          setPhaseSafe(`open`);
        }
      });
    });
  };

  const toggle = () => {
    if (phaseRef.current === `opening` || phaseRef.current === `open`) {
      close(true);

      return;
    }
    open();
  };

  const pick = (optionId: string) => {
    const option = options.find(item => item.id === optionId);
    if (option === undefined || option.disabled) {
      return;
    }
    if (option.id !== value) {
      onChange(option.id);
    }
    close(true);
  };

  const highlight = (optionId: string) => {
    setActiveId(optionId);
  };

  const moveActive = (delta: number) => {
    if (enabled.length === 0) {
      return;
    }
    const current = enabled.findIndex(option => option.id === activeId);
    const start = current === -1 ? (delta > 0 ? -1 : 0) : current;
    const next = enabled[(start + delta + enabled.length) % enabled.length];
    if (next !== undefined) {
      setActiveId(next.id);
    }
  };

  const typeahead = (key: string) => {
    if (typeaheadTimer.current !== undefined && typeof window !== `undefined`) {
      window.clearTimeout(typeaheadTimer.current);
    }
    typeaheadRef.current = `${typeaheadRef.current}${key}`.toLocaleLowerCase();

    const query = typeaheadRef.current;

    const match =
      enabled.find(option => option.label.toLocaleLowerCase().startsWith(query)) ??
      enabled.find(option => option.id.toLocaleLowerCase().startsWith(query));
    if (match !== undefined) {
      setActiveId(match.id);
    }
    if (typeof window === `undefined`) {
      return;
    }
    typeaheadTimer.current = window.setTimeout(() => {
      typeaheadRef.current = ``;
      typeaheadTimer.current = undefined;
    }, typeaheadMs);
  };

  const onKey = (event: KeyboardEvent<HTMLElement>) => {
    if (disabled) {
      return;
    }
    const { altKey, ctrlKey, key, metaKey, shiftKey, target } = event;
    if (
      expanded &&
      [` `, `Enter`].includes(key) &&
      target instanceof HTMLButtonElement &&
      target !== triggerRef.current &&
      target.getAttribute(`role`) !== SelectAria.optionRole
    ) {
      return;
    }
    if (!expanded) {
      if ([` `, `ArrowDown`, `ArrowUp`, `Enter`].includes(key)) {
        event.preventDefault();
        open();

        return;
      }
      if (key.length === 1 && !ctrlKey && !metaKey && !altKey) {
        event.preventDefault();
        open();
        typeahead(key);
      }

      return;
    }
    if (key === `Escape`) {
      event.preventDefault();
      event.stopPropagation();
      close(true);

      return;
    }
    if (key === `Tab`) {
      if (mobile) {
        const root = menuRef.current;
        if (root === null) {
          return;
        }
        const focusable = [...root.querySelectorAll<HTMLElement>(`button:not(:disabled):not([tabindex='-1'])`)];
        if (focusable.length === 0) {
          return;
        }
        const [first] = focusable;
        const last = focusable.at(-1);
        const active = document.activeElement;
        if (shiftKey && (active === first || active === root)) {
          event.preventDefault();
          last?.focus();
        } else if (!shiftKey && active === last) {
          event.preventDefault();
          first?.focus();
        }

        return;
      }
      close(false);

      return;
    }
    if (key === `ArrowDown`) {
      event.preventDefault();
      moveActive(1);

      return;
    }
    if (key === `ArrowUp`) {
      event.preventDefault();
      moveActive(-1);

      return;
    }
    if (key === `Home`) {
      event.preventDefault();
      const [first] = enabled;
      if (first !== undefined) {
        setActiveId(first.id);
      }

      return;
    }
    if (key === `End`) {
      event.preventDefault();
      const last = enabled.at(-1);
      if (last !== undefined) {
        setActiveId(last.id);
      }

      return;
    }
    if ([` `, `Enter`].includes(key)) {
      event.preventDefault();
      pick(activeId);

      return;
    }
    if (key.length === 1 && !ctrlKey && !metaKey && !altKey) {
      event.preventDefault();
      typeahead(key);
    }
  };

  useLayoutEffect(() => {
    if (!mounted) {
      return undefined;
    }
    measureRef.current();
    setReady(true);
    const frame = window.requestAnimationFrame(() => {
      if (aliveRef.current && typeof window !== `undefined`) {
        measureRef.current();
      }
    });

    return () => {
      if (typeof window !== `undefined`) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [groups, mobile, mounted, phase]);

  useEffect(() => {
    if (!mounted) {
      return undefined;
    }
    const selectedNode = optionNode(activeId);
    if (selectedNode instanceof HTMLElement && typeof selectedNode.scrollIntoView === `function`) {
      selectedNode.scrollIntoView({ block: `nearest` });
    }

    return undefined;
  }, [activeId, mounted, optionNode]);

  useEffect(() => {
    if (!mounted) {
      return undefined;
    }
    const onPointerDown = (event: PointerEvent) => {
      const { target } = event;
      if (!(target instanceof Node)) {
        return;
      }
      if (triggerRef.current?.contains(target) === true || menuRef.current?.contains(target) === true) {
        return;
      }
      closeRef.current(false);
    };

    const onViewport = () => {
      setMobile(isMobileViewport());
      measureRef.current();
    };

    const onPageHide = () => {
      finishClose(false);
    };

    const onScroll = (event: Event) => {
      if (!isMobileViewport() && event.target instanceof Node && event.target.contains(triggerRef.current)) {
        measureRef.current();
      }
    };
    window.addEventListener(`scroll`, onScroll, true);
    document.addEventListener(`pointerdown`, onPointerDown);
    window.addEventListener(`resize`, onViewport);
    window.visualViewport?.addEventListener(`resize`, onViewport);
    window.visualViewport?.addEventListener(`scroll`, onViewport);
    window.addEventListener(`pagehide`, onPageHide);

    return () => {
      window.removeEventListener(`scroll`, onScroll, true);
      document.removeEventListener(`pointerdown`, onPointerDown);
      window.removeEventListener(`resize`, onViewport);
      window.visualViewport?.removeEventListener(`resize`, onViewport);
      window.visualViewport?.removeEventListener(`scroll`, onViewport);
      window.removeEventListener(`pagehide`, onPageHide);
    };
  }, [finishClose, mounted]);

  useEffect(() => {
    if (disabled && mounted) {
      closeRef.current(false);
    }
  }, [disabled, mounted]);

  useEffect(() => {
    if (!mounted || !mobile) {
      return undefined;
    }
    const root = menuRef.current;
    const selectedNode = optionNode(activeId);
    if (selectedNode instanceof HTMLElement) {
      selectedNode.focus();
    } else {
      root?.focus();
    }

    return undefined;
  }, [activeId, mobile, mounted, optionNode]);

  useEffect(() => {
    aliveRef.current = true;

    return () => {
      aliveRef.current = false;
      clearExit();
      clearOpenFrames();
      if (typeaheadTimer.current !== undefined) {
        if (typeof window !== `undefined`) {
          window.clearTimeout(typeaheadTimer.current);
        }
        typeaheadTimer.current = undefined;
      }
    };
  }, []);

  const activeDescendant = options.some(option => option.id === activeId) ? optionDomId(activeId) : undefined;

  const menu: SelectMenuProps | undefined = mounted
    ? {
        activeDescendant,
        activeId,
        ariaLabel,
        groups: groups.filter(group => group.options.length > 0),
        listId,
        menuRef,
        mobile,
        onCancel: (event: SyntheticEvent<HTMLDialogElement>) => {
          event.preventDefault();
          close(true);
        },
        onClose: () => close(true),
        onHighlight: highlight,
        onKeyDown: onKey,
        onPick: pick,
        openUp: placement?.openUp === true,
        optionDomId,
        panelStyle: placement?.style,
        phase,
        ready: mobile || ready,
        value,
      }
    : undefined;

  return {
    ariaLabel,
    baseId,
    cn,
    disabled,
    expanded,
    icon,
    listId,
    menu,
    onTriggerKey: onKey,
    toggle,
    triggerLabel,
    triggerRef,
    variant,
  };
};
