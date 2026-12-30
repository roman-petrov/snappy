import type { PluginComposerProps } from "@snappy/sdk/contract";

import { useProjectComposerControlsState } from "./ProjectComposerControls.state";
import { ProjectComposerControlsView } from "./ProjectComposerControls.view";

export const ProjectComposerControls = (props: PluginComposerProps) => (
  <ProjectComposerControlsView {...useProjectComposerControlsState(props)} />
);
