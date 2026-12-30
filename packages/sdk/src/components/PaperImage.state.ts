import { type KeyboardEvent, type PointerEvent, useLayoutEffect, useRef, useState } from "react";

const maxScale = 4;

type Frame = { id: string; title: string; url: string };

export const usePaperImage = (gallery: readonly Frame[] = [], imageId?: string) => {
  const [cursor, setCursor] = useState<string>();
  const [loadError, setLoadError] = useState(false);
  const touch = useRef<number | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [scale, setScale] = useState(1);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const viewport = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const node = viewport.current;
    if (node !== null && open && typeof node.scrollTo === `function`) {
      node.scrollTo((node.scrollWidth - node.clientWidth) / 2, (node.scrollHeight - node.clientHeight) / 2);
    }
  }, [scale, open]);

  const index = open ? gallery.findIndex(frame => frame.id === (cursor ?? imageId)) : -1;
  const frame = gallery.at(index);
  const sequence = index >= 0 && gallery.length > 1;

  const change = (offset: number) => {
    const next = gallery.at(index + offset);
    if (sequence && index + offset >= 0 && next !== undefined) {
      setCursor(next.id);
      setScale(1);
      setLoadError(false);
    }
  };

  const panEnd = (event: PointerEvent<HTMLElement>) => {
    const start = touch.current;
    touch.current = undefined;
    const threshold = 54;
    if (start !== undefined && Math.abs(event.clientX - start) > threshold) {
      change(event.clientX < start ? 1 : -1);
    }
  };

  const panStart = (event: PointerEvent<HTMLElement>) => {
    touch.current = event.pointerType === `touch` && scale === 1 && sequence ? event.clientX : undefined;
    if (event.pointerType === `mouse` && event.button === 0 && scale > 1) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const pan = (event: PointerEvent<HTMLElement>) => {
    if (
      typeof event.currentTarget.hasPointerCapture === `function` &&
      event.currentTarget.hasPointerCapture(event.pointerId) &&
      event.pointerType === `mouse`
    ) {
      event.currentTarget.scrollBy(-event.movementX, -event.movementY);
    }
  };

  const zoomKey = (event: KeyboardEvent<HTMLElement>) => {
    event.stopPropagation();
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    if (sequence && (event.key === `ArrowLeft` || event.key === `ArrowRight`)) {
      event.preventDefault();
      change(event.key === `ArrowRight` ? 1 : -1);

      return;
    }
    const zoom: Record<string, number> = { "0": 1, "+": scale + 1, "-": scale - 1, "=": scale + 1 };
    const next = zoom[event.key];
    if (typeof next === `number`) {
      event.preventDefault();
      setScale(Math.max(1, Math.min(maxScale, next)));
    }
  };

  const show = () => {
    if (failed) {
      setFailed(false);
      setAttempt(attempt + 1);

      return;
    }
    setCursor(undefined);
    setLoadError(false);
    setOpen(true);
    setScale(1);
    dialog.current?.showModal();
  };

  return {
    attempt,
    change,
    dialog,
    failed,
    frame: index >= 0 ? frame : undefined,
    index,
    loadError,
    maxScale,
    open,
    pan,
    panEnd,
    panStart,
    retry: () => {
      setAttempt(attempt + 1);
      setLoadError(false);
    },
    scale,
    sequence,
    setFailed,
    setLoadError,
    setOpen,
    setScale,
    show,
    viewport,
    zoomKey,
  };
};
