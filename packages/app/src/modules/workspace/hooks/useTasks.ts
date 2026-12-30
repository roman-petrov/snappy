import type { TaskBoardCursor, TaskNode } from "@snappy/tasks";

import { useCallback, useEffect, useRef, useState } from "react";

import { r } from "../../../data";
import { tUi } from "../../../locales/WorkspaceLocale";

const delayMs = 80;
const maxChanged = 40;

const debounce = (load: () => void) => {
  let timer: number | undefined;

  const cancel = () => {
    if (timer !== undefined) {
      window.clearTimeout(timer);
    }
  };

  const schedule = () => {
    cancel();
    timer = window.setTimeout(load, delayMs);
  };

  return { cancel, schedule };
};

const save = async <Patch, Message>(
  patchSettings: (patch: Patch) => Promise<unknown>,
  patch: Patch,
  setError: (message: Message | string) => void,
  failMessage: Message,
) => {
  try {
    await patchSettings(patch);

    return true;
  } catch (error) {
    setError(error instanceof Error ? error.message : failMessage);

    return false;
  }
};

export const SettingsPatch = { save };

export const TaskReload = { debounce };

const listError = (caught: unknown) => {
  const message = caught instanceof Error ? caught.message : ``;
  if (message === `disconnected`) {
    return { error: tUi(`reconnecting`), reconnecting: true };
  }

  return { error: tUi(`loadWorksError`), reconnecting: false };
};

const mergeWork = (primary: TaskNode[], fallback: TaskNode[]) => {
  const ids = new Set(primary.map(task => task.id));

  return [...primary, ...fallback.filter(task => !ids.has(task.id))].toSorted(
    (left, right) => right.updatedAt.localeCompare(left.updatedAt) || right.id.localeCompare(left.id),
  );
};

const beginRefresh = (active: { current: boolean }, queued: { current: boolean }) => {
  if (active.current) {
    queued.current = true;

    return false;
  }

  active.current = true;

  return true;
};

const takeQueuedRefresh = (queued: { current: boolean }) => {
  const pending = queued.current;
  queued.current = false;

  return pending;
};

const releaseLock = (active: { current: boolean }) => {
  active.current = false;
};

export const useTasks = () => {
  const [tasks, setTasks] = useState<TaskNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | undefined>(undefined);
  const [reconnecting, setReconnecting] = useState(false);
  const [nextCursor, setNextCursor] = useState<TaskBoardCursor>();
  const [loadingMore, setLoadingMore] = useState(false);
  const paging = useRef(false);
  const loadedMore = useRef(false);
  const changedIds = useRef(new Set<string>());
  const refreshing = useRef(false);
  const refreshAgain = useRef(false);

  const load = useCallback(async () => {
    if (!beginRefresh(refreshing, refreshAgain)) {
      return;
    }

    const refresh = async () => {
      const backlog = changedIds.current;
      const changed = [...backlog].slice(0, maxChanged);

      for (const id of changed) {
        backlog.delete(id);
      }

      const mergeRefresh = (next: Awaited<ReturnType<typeof r.tasks.list>>) => {
        setTasks(previous => mergeWork(next.tasks, previous));
        if (!loadedMore.current) {
          setNextCursor(next.next);
        }
        setLoadError(undefined);
        setReconnecting(false);

        return backlog.size > 0;
      };

      try {
        return mergeRefresh(await r.tasks.list({ changed }));
      } catch (error) {
        const next = listError(error);
        setLoadError(next.error);
        setReconnecting(next.reconnecting);

        for (const id of changed) {
          backlog.add(id);
        }

        return false;
      }
    };

    const drain = async () => {
      let more = await refresh();
      setLoading(false);
      while (takeQueuedRefresh(refreshAgain) || more) {
        more = await refresh();
      }
    };

    await drain().finally(() => releaseLock(refreshing));
  }, []);

  const loadMore = async () => {
    if (nextCursor === undefined || paging.current) {
      return;
    }
    paging.current = true;
    setLoadingMore(true);
    try {
      const next = await r.tasks.list({ before: nextCursor });
      loadedMore.current = true;
      setTasks(previous => mergeWork(previous, next.tasks));
      setNextCursor(next.next);
      setReconnecting(false);
      setLoadError(undefined);
    } catch (error) {
      const failure = listError(error);
      setLoadError(failure.error);
      setReconnecting(failure.reconnecting);
    } finally {
      releaseLock(paging);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    const reload = TaskReload.debounce(() => {
      void load();
    });

    const onOffline = () => {
      setReconnecting(true);
      setLoadError(tUi(`reconnecting`));
    };

    const onOnline = () => {
      void load();
    };

    const off = r.tasks.events.on(event => {
      changedIds.current.add(event.taskId);
      reload.schedule();
    });

    const offReconnect = r.onReconnect(() => {
      setReconnecting(true);
      void load();
    });

    window.addEventListener(`offline`, onOffline);
    window.addEventListener(`online`, onOnline);

    void load();

    return () => {
      off();
      offReconnect();
      window.removeEventListener(`offline`, onOffline);
      window.removeEventListener(`online`, onOnline);

      reload.cancel();
    };
  }, [load]);

  return {
    error: loadError,
    hasMore: nextCursor !== undefined,
    loading,
    loadingMore,
    loadMore,
    reconnecting,
    refresh: load,
    tasks,
  };
};
