import { Page } from "@snappy/ui";

import { BalanceTap } from "../../../components";
import { useStudioMemoryPageState } from "./StudioMemoryPage.state";
import { StudioMemoryPageView } from "./StudioMemoryPage.view";

export const StudioMemoryPage = () => (
  <Page back title="Память" trailing={<BalanceTap />}>
    <StudioMemoryPageView {...useStudioMemoryPageState()} />
  </Page>
);
