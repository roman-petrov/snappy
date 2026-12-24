import { Page } from "@snappy/ui";

import { BalanceTap } from "../../../components";
import { useStudioArchiveState } from "./StudioArchive.state";
import { StudioArchiveView } from "./StudioArchive.view";

export const StudioArchive = () => (
  <Page back title="Архив" trailing={<BalanceTap />}>
    <StudioArchiveView {...useStudioArchiveState()} />
  </Page>
);
