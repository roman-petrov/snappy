import type { TaskPluginInfo } from "@snappy/tasks";

const togglePlugin = (plugins: readonly TaskPluginInfo[], id: string) =>
  plugins.map(item => (item.id === id && item.required !== true ? { ...item, enabled: !item.enabled } : item));

const optionalEnabledPluginIds = (plugins: readonly TaskPluginInfo[]) =>
  plugins.filter(item => item.enabled && item.required !== true).map(item => item.id);

const pluginsAfterSaveError = <T>(started: number, generation: number, recovered: T | undefined, previous: T) =>
  started === generation ? (recovered ?? previous) : undefined;

export { optionalEnabledPluginIds, pluginsAfterSaveError, togglePlugin };
