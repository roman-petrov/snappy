import type { NavigationEdge, RouterPageState } from "@snappy/router";

export type OverlayPane = { pattern: string; state: RouterPageState };

export type RouteLayer = `cover` | `flip`;

export type RouteLayerOf = (pattern: string) => RouteLayer | undefined;

type StageInput = {
  current: RouterPageState | undefined;
  layerOf?: RouteLayerOf;
  parent: (pattern: string) => string;
  path: string;
  pattern: string;
  patternAt: (pathname: string) => string;
  preserved?: RouterPageState;
  stack: readonly NavigationEdge[];
  stateAt: (pathname: string) => RouterPageState | undefined;
};

const ancestors = (pattern: string, edges: readonly NavigationEdge[]): readonly string[] => {
  const index = edges.findLastIndex(edge => edge.to === pattern && edge.from !== pattern);
  const edge = edges[index];

  return edge === undefined ? [] : [edge.from, ...ancestors(edge.from, edges.slice(0, index))];
};

const tabRoot = (
  routePattern: string,
  layerOf: RouteLayerOf | undefined,
  parent: (pattern: string) => string,
): string => {
  if (layerOf?.(routePattern) === undefined) {
    return routePattern;
  }

  const ancestor = parent(routePattern);

  return ancestor === routePattern ? routePattern : tabRoot(ancestor, layerOf, parent);
};

const tabIndex = (
  cursor: string,
  edges: readonly NavigationEdge[],
  trackAt: (pattern: string) => number | undefined,
): number | undefined =>
  ancestors(cursor, edges)
    .map(trackAt)
    .find(index => index !== undefined);

const coverChain = (pattern: string, edges: readonly NavigationEdge[], layerOf?: RouteLayerOf) => {
  const chain = [pattern, ...ancestors(pattern, edges)];
  const end = chain.findIndex((item, index) => layerOf?.(item) !== `cover` || chain.indexOf(item) !== index);

  return chain.slice(0, end === -1 ? undefined : end).toReversed();
};

const pathnameAt = (routePattern: string, path: string, patternAt: (pathname: string) => string) => {
  if (routePattern === `/`) {
    return `/`;
  }

  const parts = path === `/` ? [] : path.replace(/^\//u, ``).split(`/`);
  const truncated = `/${parts.slice(0, routePattern.split(`/`).length).join(`/`)}`;

  return patternAt(truncated) === routePattern ? truncated : `/${routePattern}`;
};

const pathAt = (
  routePattern: string,
  path: string,
  stack: readonly NavigationEdge[],
  patternAt: (pathname: string) => string,
) =>
  routePattern === `/`
    ? `/`
    : (stack.findLast(edge => edge.to === routePattern)?.toPath ?? pathnameAt(routePattern, path, patternAt));

const stage = ({
  current,
  layerOf,
  parent,
  path,
  pattern,
  patternAt,
  preserved: previous,
  stack,
  stateAt,
}: StageInput) => {
  const layer = layerOf?.(pattern);
  const tabRootState = stateAt(pathAt(tabRoot(pattern, layerOf, parent), path, stack, patternAt));

  const preserved =
    layer === `flip`
      ? undefined
      : layer === undefined && current !== undefined
        ? current
        : layer === `cover`
          ? (tabRootState ?? previous ?? current)
          : previous;

  const idle = layer === undefined ? undefined : layer === `cover` ? preserved : current;

  if (layer !== `cover`) {
    return { idle, panes: [], preserved };
  }

  const panes = coverChain(pattern, stack, layerOf).flatMap(stackPattern => {
    const state =
      stackPattern === pattern && current !== undefined
        ? current
        : stateAt(pathAt(stackPattern, path, stack, patternAt));

    return state === undefined ? [] : [{ pattern: stackPattern, state }];
  });

  return { idle, panes, preserved };
};

export const RouteStack = { stage, tabIndex, tabRoot };
