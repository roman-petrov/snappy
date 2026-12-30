import { useEffect, useRef, useState } from "react";

const delay = 420;
const gap = 8;

export const useTapHint = (enabled: boolean) => {
  const [anchor, setAnchor] = useState<HTMLElement>();
  const control = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!enabled) {
      setAnchor(undefined);

      return undefined;
    }
    const target = control.current?.parentElement;
    if (target === undefined || target === null) {
      return undefined;
    }
    let timer: number | undefined;

    const hide = () => {
      window.clearTimeout(timer);
      setAnchor(undefined);
    };

    const show = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAnchor(target), delay);
    };

    const enter = (event: PointerEvent) => {
      if (event.pointerType === `mouse`) {
        show();
      }
    };

    const focus = () => {
      if (target.matches(`:focus-visible`)) {
        show();
      }
    };
    target.addEventListener(`pointerenter`, enter);
    target.addEventListener(`focus`, focus);
    target.addEventListener(`pointerleave`, hide);
    target.addEventListener(`pointerdown`, hide);
    target.addEventListener(`keydown`, hide);
    target.addEventListener(`blur`, hide);

    return () => {
      window.clearTimeout(timer);
      target.removeEventListener(`pointerenter`, enter);
      target.removeEventListener(`focus`, focus);
      target.removeEventListener(`pointerleave`, hide);
      target.removeEventListener(`pointerdown`, hide);
      target.removeEventListener(`keydown`, hide);
      target.removeEventListener(`blur`, hide);
    };
  }, [enabled]);
  useEffect(() => {
    if (anchor === undefined) {
      return undefined;
    }
    const hide = () => setAnchor(undefined);

    const dismiss = (event: KeyboardEvent) => {
      if (event.key === `Escape`) {
        hide();
      }
    };
    window.addEventListener(`keydown`, dismiss);
    window.addEventListener(`scroll`, hide, true);
    window.addEventListener(`resize`, hide);

    return () => {
      window.removeEventListener(`scroll`, hide, true);
      window.removeEventListener(`resize`, hide);
      window.removeEventListener(`keydown`, dismiss);
    };
  }, [anchor]);
  const position = (hint: HTMLSpanElement | null) => {
    if (hint === null || anchor === undefined) {
      return;
    }
    const rect = anchor.getBoundingClientRect();

    const left = Math.max(
      gap,
      Math.min(
        rect.left + (rect.width - hint.offsetWidth) / 2,
        document.documentElement.clientWidth - hint.offsetWidth - gap,
      ),
    );

    const top =
      rect.bottom + hint.offsetHeight + gap > window.innerHeight
        ? rect.top - hint.offsetHeight - gap
        : rect.bottom + gap;
    hint.style.left = `${left}px`;
    hint.style.top = `${Math.max(gap, top)}px`;
  };

  return { control, position, visible: enabled && Boolean(anchor) };
};
