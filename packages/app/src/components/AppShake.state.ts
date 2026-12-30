import { useRouterGo } from "@snappy/app-router";

import { r } from "../data";

export const useAppShakeState = () => {
  const go = useRouterGo();

  return { action: async () => go(`/`), signedIn: r.auth };
};
