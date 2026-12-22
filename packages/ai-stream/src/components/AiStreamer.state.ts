import { useCallback, useEffect, useMemo, useRef } from "react";

import type { AiStreamerProps } from "./AiStreamer";

import { type AnnotatedDocument, Markdown, Stream } from "../core";
import { AiStreamTheme } from "../themes";

type DocCache = { doc: AnnotatedDocument; text: string };

export const useAiStreamerState = ({ onTailBusyChange, streaming, text, theme: themeKey }: AiStreamerProps) => {
  const theme = AiStreamTheme[themeKey];
  const cacheRef = useRef<DocCache | undefined>(undefined);

  const doc = useMemo(() => {
    const parsed = Markdown.pieces(text);
    const pieces = streaming ? Stream.apply(parsed, Stream.fenceOpen(text)) : parsed;
    const next = Stream.doc(pieces);
    const previous = cacheRef.current;

    if (!streaming || previous === undefined || !text.startsWith(previous.text)) {
      cacheRef.current = { doc: next, text };

      return next;
    }

    const reusable = Math.min(previous.doc.length, next.length) - 1;

    if (reusable <= 0) {
      cacheRef.current = { doc: next, text };

      return next;
    }

    const merged = next.map((piece, index) => (index < reusable ? (previous.doc[index] ?? piece) : piece));
    cacheRef.current = { doc: merged, text };

    return merged;
  }, [streaming, text]);

  const busyKeysRef = useRef(new Set<string>());
  const busyRef = useRef(false);
  const onTailBusyChangeRef = useRef(onTailBusyChange);
  onTailBusyChangeRef.current = onTailBusyChange;

  const onCodeBusyChange = useCallback((key: string, active: boolean) => {
    const keys = busyKeysRef.current;
    const previous = keys.has(key);

    if (previous === active) {
      return;
    }

    if (active) {
      keys.add(key);
    } else {
      keys.delete(key);
    }

    const next = keys.size > 0;

    if (next !== busyRef.current) {
      busyRef.current = next;
      onTailBusyChangeRef.current?.(next);
    }
  }, []);

  useEffect(() => {
    const keys = busyKeysRef.current;

    if (!busyRef.current) {
      onTailBusyChangeRef.current?.(false);
    }

    return () => {
      keys.clear();

      if (busyRef.current) {
        busyRef.current = false;
        onTailBusyChangeRef.current?.(false);
      }
    };
  }, []);

  return { doc, onCodeBusyChange, theme };
};
