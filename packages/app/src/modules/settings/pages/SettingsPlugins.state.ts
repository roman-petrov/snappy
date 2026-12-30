import type { TaskPluginInfo } from "@snappy/tasks";

import { usePlugins } from "@snappy/sdk/registry";
import { Layers } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { r } from "../../../data";
import { optionalEnabledPluginIds, pluginsAfterSaveError, togglePlugin } from "./SettingsPlugins.helpers";

export const useSettingsPluginsState = () => {
  const [, patch] = r.settings();
  const registry = usePlugins();
  const [plugins, setPlugins] = useState<TaskPluginInfo[] | undefined>(undefined);
  const [error, setError] = useState<`load` | `save` | undefined>(undefined);
  const pluginsRef = useRef(plugins);
  const generation = useRef(0);

  useEffect(() => {
    let cancelled = false;
    void r.tasks
      .plugins()
      .then(list => {
        if (!cancelled) {
          pluginsRef.current = list;
          setPlugins(list);
        }

        return undefined;
      })
      .catch(() => {
        if (!cancelled) {
          setError(`load`);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = useCallback(
    async (plugin: TaskPluginInfo) => {
      const { current } = pluginsRef;
      if (plugin.required === true || current === undefined) {
        return;
      }
      const next = togglePlugin(current, plugin.id);
      const started = generation.current + 1;
      generation.current = started;
      pluginsRef.current = next;
      setPlugins(next);
      setError(undefined);
      try {
        await patch({ enabledPlugins: optionalEnabledPluginIds(next) });
      } catch {
        const recovered = await r.tasks.plugins().then(
          list => list,
          () => undefined,
        );

        const { current: latest } = pluginsRef;
        const restored = pluginsAfterSaveError(started, generation.current, recovered, current);
        if (restored === undefined || latest !== next) {
          return;
        }
        pluginsRef.current = restored;
        setPlugins(restored);
        setError(`save`);
      }
    },
    [patch],
  );

  const loading = plugins === undefined && error === undefined;

  const rows = (plugins ?? []).map(plugin => ({
    Icon: registry.find(item => item.manifest.id === plugin.id)?.icon ?? Layers,
    locked: loading || plugin.required === true,
    plugin,
    toggle: async () => toggle(plugin),
  }));

  return { error, loading, rows };
};
