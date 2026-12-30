import { localizePlugin } from "@snappy/sdk/registry";
import { SwitchDisplay } from "@snappy/ui";
import { Layers } from "lucide-react";

import type { useSettingsPluginsState } from "./SettingsPlugins.state";

import { t } from "../../../core";
import { SettingsCard, SettingsCardRow, SettingsCards, SettingsShell } from "../components";

export type SettingsPluginsViewProps = ReturnType<typeof useSettingsPluginsState>;

export const SettingsPluginsView = ({ error, loading, rows }: SettingsPluginsViewProps) => (
  <SettingsShell back title={t(`settings.plugins.title`)}>
    <SettingsCards>
      <SettingsCard lead={t(`settings.plugins.lead`)}>
        {loading ? (
          <SettingsCardRow disabled icon={<Layers size={15} />} text={t(`settings.plugins.loading`)} />
        ) : undefined}
        {error === undefined ? undefined : (
          <SettingsCardRow
            disabled
            icon={<Layers size={15} />}
            text={t(error === `load` ? `settings.plugins.loadFailed` : `settings.plugins.saveFailed`)}
            wrap
          />
        )}
        {rows.map(({ Icon, locked, plugin, toggle }) => {
          const copy = localizePlugin(plugin);

          return (
            <SettingsCardRow
              aria-checked={plugin.enabled}
              bottom={
                plugin.required === true ? `${copy.description} · ${t(`settings.plugins.required`)}` : copy.description
              }
              disabled={locked}
              icon={<Icon size={17} />}
              key={plugin.id}
              onClick={toggle}
              right={<SwitchDisplay checked={plugin.enabled} disabled={locked} />}
              role="switch"
              text={copy.name}
              wrap
            />
          );
        })}
      </SettingsCard>
    </SettingsCards>
  </SettingsShell>
);
