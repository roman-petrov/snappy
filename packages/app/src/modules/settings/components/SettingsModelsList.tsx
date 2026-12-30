import type { ModelPurpose } from "@snappy/ai/model";

import { useSettingsModelsListState } from "./SettingsModelsList.state";
import { SettingsModelsListView } from "./SettingsModelsList.view";

export type SettingsModelsListProps = { purpose: ModelPurpose };

export const SettingsModelsList = (props: SettingsModelsListProps) => (
  <SettingsModelsListView {...useSettingsModelsListState(props)} />
);
