/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/no-expression-statements */
import { Dom } from "@snappy/browser";
import { _ } from "@snappy/core";
import { useEffectOnce } from "@snappy/hooks";
import { useCallback, useEffect, useMemo, useState } from "react";

import { type HostContext, McpApp } from "../../../../client";

type McpHostOptions = {
  onToolCancelled?: (reason: string) => void;
  onToolInput?: (input: Record<string, unknown> | undefined) => void;
  onToolResult?: (result: unknown) => void;
};

const fixedHeightOf = (dimensions: HostContext[`containerDimensions`]) =>
  dimensions?.height !== undefined && dimensions.maxHeight === undefined;

const boardStyleOf = (dimensions: HostContext[`containerDimensions`]) => {
  if (dimensions === undefined) {
    return undefined;
  }
  if (fixedHeightOf(dimensions)) {
    return { height: `100vh` };
  }
  if (dimensions.maxHeight !== undefined) {
    return { maxHeight: `${dimensions.maxHeight}px` };
  }

  return undefined;
};

const applyDocumentSize = (dimensions: HostContext[`containerDimensions`]) => {
  const html = document.documentElement;
  html.style.height = fixedHeightOf(dimensions) ? `100vh` : `auto`;
  html.style.maxHeight =
    !fixedHeightOf(dimensions) && dimensions?.maxHeight !== undefined ? `${dimensions.maxHeight}px` : ``;
};

const contentSize = () => {
  const board = document.querySelector(`article`);

  const height =
    board instanceof HTMLElement
      ? board.getBoundingClientRect().height
      : Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);

  return { height, width: window.innerWidth };
};

export const useMcpHost = ({ onToolCancelled, onToolInput, onToolResult }: McpHostOptions = {}) => {
  const [dimensions, setDimensions] = useState<HostContext[`containerDimensions`]>();

  const app = useMemo(
    () =>
      McpApp({
        onHostContext: context => {
          if (context.containerDimensions !== undefined) {
            setDimensions(context.containerDimensions);
          }
        },
      }),
    [],
  );

  useEffectOnce(() => {
    app.on(`ui/notifications/tool-input`, parameters => {
      const input =
        parameters !== null &&
        _.isObject(parameters) &&
        `arguments` in parameters &&
        parameters.arguments !== null &&
        _.isObject(parameters.arguments)
          ? (parameters.arguments as Record<string, unknown>)
          : undefined;
      onToolInput?.(input);
    });
    app.on(`ui/notifications/tool-result`, parameters => {
      onToolResult?.(parameters);
    });
    app.on(`ui/notifications/tool-cancelled`, parameters => {
      const reason =
        parameters !== null && _.isObject(parameters) && `reason` in parameters && _.isString(parameters.reason)
          ? parameters.reason
          : ``;
      onToolCancelled?.(reason);
    });
    app.on(`ui/notifications/host-context-changed`, parameters => {
      app.applyHostContext(parameters as HostContext);
    });

    void app.connect();
    void document.fonts.ready.then(() => {
      app.reportSize(contentSize());

      return undefined;
    });

    return () => {
      app.disconnect();
    };
  });

  useEffect(() => {
    applyDocumentSize(dimensions);
    app.reportSize(contentSize());
  }, [app, dimensions]);

  const watchSize = useCallback(
    (element: HTMLElement) =>
      Dom.watchSize(element, () => {
        app.reportSize(contentSize());
      }),
    [app],
  );

  return { boardStyle: boardStyleOf(dimensions), watchSize };
};
