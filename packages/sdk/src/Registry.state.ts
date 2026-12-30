import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

import type { TaskClientPlugin, TaskClientPluginLoader } from "./Contract";

export type PluginProviderProps = { children: ReactNode; loaders: Record<string, TaskClientPluginLoader> };

type PluginRegistryValue = {
  get: (pluginId: string) => TaskClientPlugin | undefined;
  load: (pluginId: string) => void;
  loaded: readonly TaskClientPlugin[];
};

export const PluginContext = createContext<PluginRegistryValue>({
  get: () => undefined,
  load: () => undefined,
  loaded: [],
});

export const usePluginRegistryState = ({ children, loaders }: PluginProviderProps) => {
  const [loaded, setLoaded] = useState<Record<string, TaskClientPlugin>>({});
  const pendingRef = useRef(new Set<string>());
  const attemptsRef = useRef(new Map<string, { failures: number; loader: TaskClientPluginLoader }>());
  const loadersRef = useRef(loaders);
  const loadedRef = useRef(loaded);
  const loadedLoadersRef = useRef<Record<string, TaskClientPluginLoader>>({});
  const loadRef = useRef<(pluginId: string) => void>(() => undefined);
  loadersRef.current = loaders;
  loadedRef.current = loaded;

  const load = useCallback((pluginId: string) => {
    const loader = loadersRef.current[pluginId];
    if (
      pluginId === `` ||
      loader === undefined ||
      pendingRef.current.has(pluginId) ||
      (loadedRef.current[pluginId] !== undefined && loadedLoadersRef.current[pluginId] === loader)
    ) {
      return;
    }
    const previous = attemptsRef.current.get(pluginId);
    const attempt = previous?.loader === loader ? previous : { failures: 0, loader };
    attemptsRef.current.set(pluginId, attempt);
    pendingRef.current.add(pluginId);
    let failed = false;
    void loader()
      .then(plugin => {
        if (loadersRef.current[pluginId] === loader) {
          loadedLoadersRef.current[pluginId] = loader;
          setLoaded(current => ({ ...current, [pluginId]: plugin }));
        }

        return plugin;
      })
      .catch(() => {
        failed = true;
        attempt.failures += 1;
      })
      .finally(() => {
        pendingRef.current.delete(pluginId);
        if ((failed && attempt.failures === 1) || loadersRef.current[pluginId] !== loader) {
          loadRef.current(pluginId);
        }
      });
  }, []);

  loadRef.current = load;

  useEffect(() => {
    for (const pluginId of Object.keys(loadedRef.current)) {
      load(pluginId);
    }
  }, [load, loaders]);

  const value = useMemo(
    () => ({ get: (pluginId: string) => loaded[pluginId], load, loaded: Object.values(loaded) }),
    [load, loaded],
  );

  return { children, value };
};

export const usePlugins = (): readonly TaskClientPlugin[] => useContext(PluginContext).loaded;

export const useTaskPlugin = (pluginId: string): TaskClientPlugin | undefined => {
  const { get, load } = useContext(PluginContext);

  useEffect(() => load(pluginId), [load, pluginId]);

  return get(pluginId);
};
