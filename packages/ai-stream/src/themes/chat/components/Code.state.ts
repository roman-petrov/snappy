import { Html } from "@snappy/browser/html";
import { Copy } from "@snappy/platform";
import { useStoreValue } from "@snappy/store";
import { $theme, Theme } from "@snappy/ui";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Code, type CodeInput, CodeStream, type CodeViewProps } from "../../../core";

const code = Code();
const safeCodeHtml = async (input: CodeInput) => Html.sanitize(await code(input));
const { isShikiHtml } = CodeStream;

export const useCodeState = ({ onBusyChange, piece }: CodeViewProps) => {
  const { closed, html: seedHtml, lang, source } = piece;
  const theme = useStoreValue($theme);
  const themeName = Theme.effective(theme) === `dark` ? `dark-plus` : `light-plus`;
  const paintKey = `${lang}\0${source}\0${themeName}\0${closed}`;
  const [painted, setPainted] = useState(() => ({ html: seedHtml, key: `` }));
  const pending = painted.key !== paintKey;
  const busyChangeRef = useRef(onBusyChange);
  busyChangeRef.current = onBusyChange;

  useLayoutEffect(() => {
    if (seedHtml === ``) {
      return;
    }

    setPainted(current => {
      if (current.html === seedHtml) {
        return current;
      }

      if (isShikiHtml(seedHtml) || !isShikiHtml(current.html)) {
        return { ...current, html: seedHtml };
      }

      return current;
    });
  }, [seedHtml]);

  useEffect(() => {
    if (!pending) {
      return undefined;
    }

    let alive = true;
    const key = paintKey;

    const run = async () => {
      const safe = await safeCodeHtml({ closed, lang, source, theme: themeName });

      if (!alive) {
        return;
      }

      setPainted({ html: safe, key });
    };

    void run();

    return () => {
      alive = false;
    };
  }, [closed, lang, pending, paintKey, source, themeName]);

  useLayoutEffect(() => {
    busyChangeRef.current?.(pending);
  }, [pending]);

  useLayoutEffect(
    () => () => {
      busyChangeRef.current?.(false);
    },
    [],
  );

  const copy = async () => Copy.html(await safeCodeHtml({ closed: true, lang, source, theme: themeName }));
  const copyable = closed;
  const resolvedHtml = painted.html === `` ? seedHtml : painted.html;

  return { copy, copyable, html: resolvedHtml };
};
