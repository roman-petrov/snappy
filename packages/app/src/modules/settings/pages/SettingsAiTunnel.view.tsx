import { ErrorAlert, PasswordInput, SwitchDisplay } from "@snappy/ui";
import { KeyRound } from "lucide-react";

import type { useSettingsAiTunnelState } from "./SettingsAiTunnel.state";

import { t } from "../../../core";
import { SettingsCard, SettingsCardRow, SettingsShell } from "../components";

export type SettingsAiTunnelViewProps = ReturnType<typeof useSettingsAiTunnelState>;

export const SettingsAiTunnelView = ({
  aiTunnelDirect,
  failed,
  loading,
  savingKey,
  setTunnelKey,
  toggleDirect,
  tunnelKey,
  tunnelKeyBlur,
}: SettingsAiTunnelViewProps) => (
  <SettingsShell back title={t(`settings.aiTunnel.title`)}>
    <SettingsCard lead={t(`settings.aiTunnel.connectionLead`)} title={t(`settings.aiTunnel.connection`)}>
      <SettingsCardRow
        aria-checked={aiTunnelDirect}
        disabled={loading}
        icon={<KeyRound size={15} />}
        onClick={toggleDirect}
        right={<SwitchDisplay checked={aiTunnelDirect} disabled={loading} />}
        role="switch"
        text={t(`settings.aiTunnel.directSwitch`)}
        wrap
      />
    </SettingsCard>
    {failed ? (
      <div role="alert">
        <ErrorAlert text={t(`settings.aiTunnel.saveFailed`)} />
      </div>
    ) : undefined}
    <SettingsCard form lead={t(`settings.aiTunnel.keyLead`)} title={t(`settings.aiTunnel.keySection`)}>
      <PasswordInput
        disabled={loading || savingKey || !aiTunnelDirect}
        label={t(`settings.aiTunnel.keyLabel`)}
        onBlur={tunnelKeyBlur}
        onChange={setTunnelKey}
        value={tunnelKey}
      />
    </SettingsCard>
  </SettingsShell>
);
