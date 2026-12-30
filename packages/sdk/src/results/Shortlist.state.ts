/* eslint-disable functional/no-expression-statements */
import { useEffect, useId, useRef, useState } from "react";

export const useShortlistState = () => {
  const [selected, setSelected] = useState<number | undefined>(undefined);
  const panelId = useId();
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  const close = () => {
    setSelected(undefined);
    trigger.current?.focus();
  };

  const select = (index: number, button: HTMLButtonElement | null) => {
    trigger.current = button;
    if (selected === index) {
      close();
    } else {
      setSelected(index);
    }
  };

  useEffect(() => {
    if (selected !== undefined) {
      panelHeading.current?.focus();
    }
  }, [selected]);

  return { close, panelHeading, panelId, select, selected };
};
