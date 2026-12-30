import { type KeyboardEvent, useLayoutEffect, useRef } from "react";

import type { TabsProps } from "./Tabs";

export const useTabsState = <T extends string>({
  disabled = false,
  isActive,
  onChange,
  options,
  stretch = false,
  value,
}: TabsProps<T>) => {
  const multiple = isActive !== undefined;
  const tabNodes = useRef<(HTMLButtonElement | undefined)[]>([]);
  const selectedFlags = options.map(option => isActive?.(option.value) ?? option.value === value);
  const selectedIndex = selectedFlags.indexOf(true);
  const anySelected = selectedIndex !== -1;
  const previous = useRef<HTMLButtonElement | undefined>(undefined);

  useLayoutEffect(() => {
    const current = multiple || !anySelected ? undefined : tabNodes.current[selectedIndex];
    const from = previous.current;
    previous.current = current;
    if (current === undefined || from === current) {
      return;
    }
    const slide = from?.isConnected === true && from.offsetTop === current.offsetTop && current.offsetWidth > 0;
    current.style.setProperty(`--tab-from`, slide ? `${from.offsetLeft - current.offsetLeft}px` : `0px`);
    current.style.setProperty(`--tab-scale`, slide ? String(from.offsetWidth / current.offsetWidth) : `1`);
  }, [anySelected, multiple, selectedIndex, value]);

  const items = options.map((option, index) => {
    const selected = selectedFlags[index] === true;

    return {
      label: option.label,
      pressed: multiple ? selected : undefined,
      role: multiple ? undefined : (`tab` as const),
      selected: multiple ? undefined : selected,
      setTabNode: (node: HTMLButtonElement | null) => {
        tabNodes.current[index] = node ?? undefined;
      },
      tabIndex: multiple || selected || (!anySelected && index === 0) ? 0 : -1,
      title: option.title,
      value: option.value,
    };
  });

  const choose = (next: T) => {
    if (!disabled) {
      onChange(next);
    }
  };

  const focusAt = (index: number) => {
    tabNodes.current[index]?.focus();
  };

  const move = (from: number, delta: number) => {
    if (options.length === 0) {
      return;
    }
    const nextIndex = (from + delta + options.length) % options.length;
    const next = options[nextIndex];
    if (next === undefined) {
      return;
    }
    if (!multiple) {
      choose(next.value);
    }
    focusAt(nextIndex);
  };

  const moveTo = (index: number) => {
    const next = options[index];
    if (next === undefined) {
      return;
    }
    if (!multiple) {
      choose(next.value);
    }
    focusAt(index);
  };

  const handleTabKey = (event: KeyboardEvent<HTMLButtonElement>, current: T) => {
    const index = options.findIndex(option => option.value === current);
    if (index === -1) {
      return;
    }
    if (event.key === `ArrowRight` || event.key === `ArrowDown`) {
      event.preventDefault();
      move(index, 1);

      return;
    }
    if (event.key === `ArrowLeft` || event.key === `ArrowUp`) {
      event.preventDefault();
      move(index, -1);

      return;
    }
    if (event.key === `Home`) {
      event.preventDefault();
      moveTo(0);

      return;
    }
    if (event.key === `End`) {
      event.preventDefault();
      moveTo(options.length - 1);
    }
  };

  return {
    choose,
    disabled,
    handleTabKey,
    items,
    listRole: multiple ? (`group` as const) : (`tablist` as const),
    stretch,
  };
};
