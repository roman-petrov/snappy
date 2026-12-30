import { ErrorAlert } from "@snappy/ui";

import type { useSettingsModelsImageState } from "./SettingsModelsImage.state";

import { t } from "../../../../core";
import { SettingsCard, SettingsCards, SettingsModelsList, SettingsOptionRows, SettingsShell } from "../../components";

export type SettingsModelsImageViewProps = ReturnType<typeof useSettingsModelsImageState>;

export const SettingsModelsImageView = ({
  error,
  qualityOptions,
  qualityValue,
  selectQuality,
}: SettingsModelsImageViewProps) => (
  <SettingsShell back lead={t(`settings.models.availability.lead`)} title={t(`settings.models.image.title`)}>
    <SettingsModelsList purpose="image" />
    {error ? (
      <div role="alert">
        <ErrorAlert text={t(`settings.models.image.saveFailed`)} />
      </div>
    ) : undefined}
    <SettingsCards>
      <SettingsCard title={t(`settings.models.image.quality`)}>
        <SettingsOptionRows
          options={qualityOptions.map(quality => ({
            label: t(`settings.models.image.qualityValue.${quality}`),
            value: quality,
          }))}
          select={selectQuality}
          value={qualityValue}
        />
      </SettingsCard>
    </SettingsCards>
  </SettingsShell>
);
