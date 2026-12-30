/* eslint-disable react/only-export-components */
import type { TaskPluginManifest } from "@snappy/tasks";

import { Language } from "@snappy/ui";

import type { TaskClientPlugin } from "./Contract";

import { type PluginProviderProps, usePluginRegistryState } from "./Registry.state";
import { PluginProviderView } from "./Registry.view";

export type { PluginProviderProps } from "./Registry.state";

export { usePlugins, useTaskPlugin } from "./Registry.state";

export const PluginProvider = (props: PluginProviderProps) => <PluginProviderView {...usePluginRegistryState(props)} />;

export const localizePlugin = <T extends TaskPluginManifest>(plugin: T): T => ({
  ...plugin,
  ...plugin.locales?.[Language.locale()],
});

export const pluginShortName = (plugin: TaskClientPlugin | undefined) =>
  plugin === undefined
    ? undefined
    : typeof plugin.shortName === `string`
      ? plugin.shortName
      : (plugin.shortName?.[Language.locale()] ?? localizePlugin(plugin.manifest).name);
