import { PluginContext, type usePluginRegistryState } from "./Registry.state";

export type PluginProviderViewProps = ReturnType<typeof usePluginRegistryState>;

export const PluginProviderView = ({ children, value }: PluginProviderViewProps) => (
  <PluginContext.Provider value={value}>{children}</PluginContext.Provider>
);
