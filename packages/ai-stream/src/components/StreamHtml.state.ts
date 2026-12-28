import { Html } from "@snappy/browser/html";
import { useLayoutEffect, useRef } from "react";

import type { StreamHtmlProps } from "./StreamHtml";

export const useStreamHtmlState = ({ cn, html }: StreamHtmlProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (ref.current === null) {
      return;
    }

    ref.current.innerHTML = html === `` ? `` : Html.sanitize(html);
  }, [html]);

  return { cn, ref };
};
