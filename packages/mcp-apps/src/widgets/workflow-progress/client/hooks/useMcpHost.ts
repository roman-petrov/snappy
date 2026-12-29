/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/no-expression-statements */
import { Dom } from "@snappy/browser";
import { _ } from "@snappy/core";
import { useEffectOnce } from "@snappy/hooks";
import { useCallback, useMemo, useState } from "react";

import { type HostContext, McpApp } from "../../../../client";

type McpHostOptions = {
  onToolCancelled?: (reason: string) => void;
  onToolInput?: (input: Record<string, unknown> | undefined) => void;
  onToolResult?: () => void;
};

const boardStyleOf = (dimensions: HostContext[`containerDimensions`]) => {
  if (dimensions === undefined) {
    return undefined;
  }
  if (dimensions.height !== undefined) {
    return { height: `100vh` };
  }
  if (dimensions.maxHeight !== undefined) {
    return { maxHeight: `${dimensions.maxHeight}px` };
  }

  return undefined;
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
    app.on(`ui/notifications/tool-result`, () => {
      onToolResult?.();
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

    return () => {
      app.disconnect();
    };
  });

  const watchSize = useCallback(
    (element: HTMLElement) =>
      Dom.watchSize(element, size => {
        app.reportSize(size);
      }),
    [app],
  );

  return { boardStyle: boardStyleOf(dimensions), watchSize };
};
