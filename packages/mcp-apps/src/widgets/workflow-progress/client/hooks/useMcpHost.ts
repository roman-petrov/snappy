/* eslint-disable functional/no-expression-statements */
import { type McpUiHostContext, useApp, useHostStyles } from "@modelcontextprotocol/ext-apps/react";
import { useEffect, useState } from "react";

type ContainerDimensions = McpUiHostContext[`containerDimensions`];

type McpHostOptions = {
  onToolCancelled?: (reason: string) => void;
  onToolInput?: (input: Record<string, unknown> | undefined) => void;
  onToolResult?: (result: unknown) => void;
};

const fixedHeightOf = (dimensions: ContainerDimensions) => dimensions !== undefined && `height` in dimensions;

const maxHeightOf = (dimensions: ContainerDimensions) =>
  dimensions !== undefined && `maxHeight` in dimensions ? dimensions.maxHeight : undefined;

const boardStyleOf = (dimensions: ContainerDimensions) => {
  if (dimensions === undefined) {
    return undefined;
  }
  if (fixedHeightOf(dimensions)) {
    return { height: `100vh` };
  }
  const maxHeight = maxHeightOf(dimensions);

  return maxHeight === undefined ? undefined : { maxHeight: `${maxHeight}px` };
};

const applyDocumentSize = (dimensions: ContainerDimensions) => {
  const html = document.documentElement;
  const fixedHeight = fixedHeightOf(dimensions);
  const maxHeight = maxHeightOf(dimensions);
  html.style.height = fixedHeight ? `100vh` : `auto`;
  html.style.maxHeight = !fixedHeight && maxHeight !== undefined ? `${maxHeight}px` : ``;
};

export const useMcpHost = ({ onToolCancelled, onToolInput, onToolResult }: McpHostOptions = {}) => {
  const [dimensions, setDimensions] = useState<ContainerDimensions>();

  const { app } = useApp({
    appInfo: { name: `Snappy widgets`, version: `0.0.0` },
    capabilities: { availableDisplayModes: [`inline`, `fullscreen`] },
    onAppCreated: instance => {
      instance.addEventListener(`toolinput`, ({ arguments: input }) => {
        onToolInput?.(input);
      });
      instance.addEventListener(`toolresult`, result => {
        onToolResult?.(result);
      });
      instance.addEventListener(`toolcancelled`, ({ reason }) => {
        onToolCancelled?.(reason ?? ``);
      });
      instance.addEventListener(`hostcontextchanged`, () => {
        setDimensions(instance.getHostContext()?.containerDimensions);
      });
    },
  });

  useHostStyles(app, app?.getHostContext());

  const currentDimensions = dimensions ?? app?.getHostContext()?.containerDimensions;

  useEffect(() => {
    applyDocumentSize(currentDimensions);
  }, [currentDimensions]);

  return { boardStyle: boardStyleOf(currentDimensions) };
};
