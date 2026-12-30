import type { ModelPurpose } from "@snappy/ai/model";

import { t } from "../../../core";
import { SettingsModelsList } from "./SettingsModelsList";
import { SettingsShell } from "./SettingsShell";

export type SettingsModelsBaseProps = { purpose: ModelPurpose; title: string };

export const SettingsModelsBase = ({ purpose, title }: SettingsModelsBaseProps) => (
  <SettingsShell back lead={t(`settings.models.availability.lead`)} title={title}>
    <SettingsModelsList purpose={purpose} />
  </SettingsShell>
);
