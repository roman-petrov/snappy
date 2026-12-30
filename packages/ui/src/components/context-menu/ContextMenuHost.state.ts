import { Dom } from "@snappy/browser";
import { _ } from "@snappy/core";
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

const inset = 8;

const fit = (value: number, viewport: number, size: number) =>
  Math.max(inset, Math.min(value, viewport - size - inset));

type ContextMenuContent = ReactNode;

type ContextMenuPoint = { x: number; y: number };

type ContextMenuSource = { id: string; kind?: string };

type ContextMenuState = {
  content?: ContextMenuContent;
  open: boolean;
  point: ContextMenuPoint;
  source?: ContextMenuSource;
};

type ContextMenuToggleArgs = { content: ContextMenuContent; point: ContextMenuPoint; source: ContextMenuSource };

const initialState: ContextMenuState = { open: false, point: { x: 0, y: 0 } };

export type UseContextMenuHostStateArgs = { children: ReactNode };

export const useContextMenuHostState = ({ children }: UseContextMenuHostStateArgs) => {
  const [menu, setMenu] = useState<ContextMenuState>(initialState);
  const [point, setPoint] = useState(menu.point);
  const layerRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => {
    setMenu(current => {
      if (!current.open) {
        return current;
      }

      return { ...current, content: undefined, open: false, source: undefined };
    });
  }, []);

  const toggle = useCallback((next: ContextMenuToggleArgs) => {
    setMenu(current => {
      if (current.open && current.source?.id === next.source.id && current.source.kind === next.source.kind) {
        return { ...current, content: undefined, open: false, source: undefined };
      }

      return { content: next.content, open: true, point: next.point, source: next.source };
    });
  }, []);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (layer === null) {
      return undefined;
    }
    if (!menu.open) {
      if (layer.matches(`:popover-open`)) {
        layer.hidePopover();
      }

      return undefined;
    }
    if (!layer.matches(`:popover-open`)) {
      layer.showPopover();
    }
    const position = () => {
      const x = fit(menu.point.x, document.documentElement.clientWidth, layer.offsetWidth);
      const y = fit(menu.point.y, window.innerHeight, layer.offsetHeight);
      setPoint(current => (current.x === x && current.y === y ? current : { x, y }));
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(layer);
    window.addEventListener(`resize`, position);

    return () => {
      observer.disconnect();
      window.removeEventListener(`resize`, position);
    };
  }, [menu.content, menu.open, menu.point.x, menu.point.y]);

  useEffect(() => {
    const layer = layerRef.current;
    if (layer === null) {
      return _.noop;
    }
    const onToggle = () => {
      if (!layer.matches(`:popover-open`)) {
        close();
      }
    };

    return _.singleAction([Dom.subscribe(layer, `toggle`, onToggle)]);
  }, [close]);

  const { content } = menu;

  return { children, close, content, layerRef, open: menu.open, point, toggle };
};
