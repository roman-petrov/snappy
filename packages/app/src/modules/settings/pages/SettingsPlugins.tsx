import { useSettingsPluginsState } from "./SettingsPlugins.state";
import { SettingsPluginsView } from "./SettingsPlugins.view";

export const SettingsPlugins = () => <SettingsPluginsView {...useSettingsPluginsState()} />;
