import type { TaskNode } from "@snappy/tasks";

import { pluginShortName, usePlugins } from "@snappy/sdk/registry";
import { heroImageOf } from "@snappy/sdk/task-views";
import { Language } from "@snappy/ui";
import { type KeyboardEvent as ReactKeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { workspaceMessage } from "../../../locales/WorkspaceLocale";
import { ShortcutGuard } from "../core/ShortcutGuard";
import { type BoardFilter, TaskBoard } from "../core/TaskBoard";

const { historyLimit, partitionBoard } = TaskBoard;

export type HistoryBoardProps = {
  filter: BoardFilter;
  hasMore: boolean;
  history: TaskNode[];
  loading: boolean;
  loadingMore: boolean;
  loadMore: () => void;
  onOpen: (task: TaskNode) => void;
  onResetFilter?: () => void;
  projectNames: Record<string, string>;
  toolbar?: ReactNode;
};

type Scope = `all` | `media` | `saved`;

const storageKey = (owner: string) => `snappy:library:1:${owner}`;
const defaultPreferences = { collapsed: false, large: false, list: true, order: `recent`, saved: [] as string[] };

const parsePreferences = (raw: null | string) => {
  const preferences: unknown = JSON.parse(raw ?? `{}`);
  if (preferences instanceof Object) {
    return {
      collapsed: `collapsed` in preferences && preferences.collapsed === true,
      large: `large` in preferences && preferences.large === true,
      list: !(`list` in preferences) || preferences.list !== false,
      order:
        `order` in preferences &&
        typeof preferences.order === `string` &&
        [`cost`, `oldest`, `title`].includes(preferences.order)
          ? preferences.order
          : `recent`,
      saved:
        `saved` in preferences && Array.isArray(preferences.saved)
          ? preferences.saved.filter((id: unknown): id is string => typeof id === `string`)
          : [],
    };
  }

  return defaultPreferences;
};

const readPreferences = (owner: string) => {
  try {
    return parsePreferences(localStorage.getItem(storageKey(owner)));
  } catch {
    return defaultPreferences;
  }
};

const projectNameOf = (task: TaskNode, projectNames: Record<string, string>) =>
  task.projectId !== null && task.projectId !== `` ? projectNames[task.projectId] : undefined;

const hasMedia = (task: TaskNode): boolean =>
  [`image`, `video`].includes(task.view.kind) ||
  task.artifacts.some(file => [`image`, `video`].includes(file.kind)) ||
  task.children.some(hasMedia);

const matches = (task: TaskNode, needle: string): boolean =>
  [task.title, task.goal, task.view.title, task.view.text, ...task.artifacts.map(item => item.title)].some(
    value => value?.toLocaleLowerCase(Language.locale()).includes(needle) === true,
  ) || task.children.some(child => matches(child, needle));

export const useHistoryBoardState = ({
  filter,
  hasMore,
  history,
  loading,
  loadingMore,
  loadMore,
  onOpen,
  onResetFilter,
  projectNames,
  toolbar,
}: HistoryBoardProps) => {
  const search = useRef<HTMLInputElement>(null);
  const [pluginFilter, setPluginFilter] = useState(``);
  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.code === `KeyK` &&
        !event.defaultPrevented &&
        !ShortcutGuard(event.target) &&
        search.current !== null &&
        search.current.getClientRects().length > 0 &&
        search.current.closest(`[inert]`) === null
      ) {
        event.preventDefault();
        search.current.focus();
        search.current.select();
      }
    };
    document.addEventListener(`keydown`, focusSearch);

    return () => document.removeEventListener(`keydown`, focusSearch);
  }, []);
  const plugins = usePlugins();
  const owner = history.at(0)?.userId ?? ``;
  const [preferences, setPreferences] = useState(() => readPreferences(owner));
  const { collapsed, large, list, order } = preferences;

  const pluginOptions = useMemo(
    () => [
      { id: ``, label: workspaceMessage(`allPlugins`) },
      ...[...new Set(history.map(task => task.pluginId))].map(id => ({
        id,
        label: pluginShortName(plugins.find(plugin => plugin.manifest.id === id)) ?? id,
      })),
    ],
    [history, plugins],
  );

  const [query, setQuery] = useState(``);
  const [scope, setScope] = useState<Scope>(`all`);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    setPreferences(readPreferences(owner));
    setStorageError(false);
  }, [owner]);
  useEffect(() => setExpanded(false), [filter, scope, pluginFilter]);
  const update = (next: typeof preferences) => {
    setPreferences(next);
    try {
      localStorage.setItem(storageKey(owner), JSON.stringify(next));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  };

  const needle = query.trim().toLocaleLowerCase(Language.locale());
  const saved = useMemo(() => new Set(preferences.saved), [preferences.saved]);

  const filtered = useMemo(
    () =>
      partitionBoard(history, filter).history.filter(task => {
        if (pluginFilter !== `` && task.pluginId !== pluginFilter) {
          return false;
        }
        if (scope === `saved` && !saved.has(task.id)) {
          return false;
        }
        if (scope === `media` && !hasMedia(task)) {
          return false;
        }

        return (
          needle === `` ||
          projectNameOf(task, projectNames)?.toLocaleLowerCase(Language.locale()).includes(needle) === true ||
          matches(task, needle)
        );
      }),
    [filter, history, needle, projectNames, saved, scope, pluginFilter],
  );

  const ordered = useMemo(() => {
    if (order === `title`) {
      return filtered.toSorted((a, b) => a.title.localeCompare(b.title, Language.locale(), { numeric: true }));
    }
    if (order === `cost`) {
      return filtered.toSorted((a, b) => b.spentRub - a.spentRub);
    }
    if (order === `oldest`) {
      return filtered.toReversed();
    }

    return filtered;
  }, [filtered, order]);

  const limited = needle === `` && order === `recent` && scope === `all` && filtered.length > historyLimit;
  const shown = limited && !expanded ? ordered.slice(0, historyLimit) : ordered;

  const clearSearch = () => {
    setQuery(``);
    search.current?.focus();
  };

  const searchKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === `Escape`) {
      clearSearch();
    }
    if (event.key === `Enter` && needle !== `` && shown.length === 1 && shown[0] !== undefined) {
      onOpen(shown[0]);
    }
  };

  const gallery = shown.flatMap(task => {
    const plugin = plugins.find(item => item.manifest.id === task.pluginId);
    const photo = plugin?.boardImage?.(task) ?? heroImageOf(task);

    return photo === undefined ? [] : [{ id: task.id, title: task.title, url: photo.url }];
  });

  return {
    canReset: needle !== `` || pluginFilter !== `` || filter !== `all` || scope !== `all`,
    clearSearch,
    collapsed: collapsed && needle === ``,
    count: filtered.length,
    emptyCopy:
      pluginFilter !== `` && needle === ``
        ? workspaceMessage(`noPluginWorks`)
        : needle === ``
          ? scope === `saved`
            ? workspaceMessage(`favoritesHint`)
            : scope === `media`
              ? workspaceMessage(`mediaHint`)
              : workspaceMessage(`resultsHint`)
          : workspaceMessage(`noMatches`),
    expanded,
    filteredBy: filter !== `all` || pluginFilter !== `` || order !== `recent`,
    filtersOpen,
    gallery,
    hasMore: hasMore && (!limited || expanded),
    large,
    list,
    loading,
    loadingMore,
    loadMore,
    notes: shown.map(task => ({ projectName: projectNameOf(task, projectNames), saved: saved.has(task.id), task })),
    onOpen,
    order,
    pluginFilter,
    pluginFilterLabel: pluginOptions.find(option => option.id === pluginFilter)?.label ?? pluginFilter,
    pluginOptions,
    query,
    resetFilters: () => {
      onResetFilter?.();
      setPluginFilter(``);
      setScope(`all`);
      setExpanded(false);
      update({ ...preferences, collapsed: false });
      clearSearch();
    },
    scope,
    search,
    searching: needle !== ``,
    searchKey,
    setOrder: (value: string) => update({ ...preferences, order: value }),
    setPluginFilter,
    setQuery,
    setScope,
    showMore: limited,
    storageError,
    toggleCollapsed: () => update({ ...preferences, collapsed: !collapsed }),
    toggleExpanded: () => setExpanded(!expanded),
    toggleFilters: () => setFiltersOpen(!filtersOpen),
    toggleList: () => update({ ...preferences, list: !list }),
    toggleSaved: (id: string) =>
      update({
        ...preferences,
        saved: saved.has(id) ? preferences.saved.filter(item => item !== id) : [id, ...preferences.saved],
      }),
    toggleSize: () => update({ ...preferences, large: !large }),
    toolbar,
  };
};
