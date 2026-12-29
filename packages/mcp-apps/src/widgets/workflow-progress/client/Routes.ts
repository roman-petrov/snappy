import { Router } from "@snappy/router";

import { WorkflowProgress } from "./";

export const Routes = Router({
  routes: { progress: { page: WorkflowProgress, path: `progress` } },
  start: { index: WorkflowProgress, public: routes => [`/`, routes.progress], signIn: routes => routes.progress },
});
