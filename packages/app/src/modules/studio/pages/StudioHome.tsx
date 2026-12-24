import { Page } from "@snappy/ui";

import { TabHeaderContent } from "../../../components";
import { useStudioHomeState } from "./StudioHome.state";
import { StudioHomeView } from "./StudioHome.view";

export const StudioHome = () => (
  <Page tab trailing={<TabHeaderContent />}>
    <StudioHomeView {...useStudioHomeState()} />
  </Page>
);
