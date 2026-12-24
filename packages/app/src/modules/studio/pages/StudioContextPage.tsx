import { Page } from "@snappy/ui";

import { BalanceTap } from "../../../components";
import { useStudioContextPageState } from "./StudioContextPage.state";
import { StudioContextPageView } from "./StudioContextPage.view";

export const StudioContextPage = () => (
  <Page back title="Контекст" trailing={<BalanceTap />}>
    <StudioContextPageView {...useStudioContextPageState()} />
  </Page>
);
