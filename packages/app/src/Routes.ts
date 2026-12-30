import { Router } from "@snappy/router";

import { KnownUser } from "./core";
import { AuthRoutes, BillingRoutes, LegalRoutes, SettingsRoutes, Workspace, WorkspaceRoutes } from "./modules";

export const Routes = Router({
  routes: {
    auth: AuthRoutes,
    billing: BillingRoutes,
    legal: LegalRoutes,
    settings: SettingsRoutes,
    workspace: WorkspaceRoutes,
  },
  start: {
    index: Workspace,
    public: r => [
      r.auth.emailVerified,
      r.auth.forgotPassword,
      r.auth.resetPassword,
      r.auth.signIn,
      r.auth.signUp,
      r.billing.robokassa.fail,
      r.billing.robokassa.success,
      r.legal.privacy,
      r.legal.terms,
    ],
    signIn: r => (KnownUser.marked() ? r.auth.signIn : r.auth.signUp),
  },
});
