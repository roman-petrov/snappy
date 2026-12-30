import { composerModelsLabels } from "./ComposerModels.labels";
import { type ComposerModelsProps, useComposerModelsState } from "./ComposerModels.state";
import { ComposerModelsView } from "./ComposerModels.view";

export type { ComposerModelsProps } from "./ComposerModels.state";

export const ComposerModels = (props: ComposerModelsProps) => (
  <ComposerModelsView {...useComposerModelsState(composerModelsLabels(), props)} />
);
