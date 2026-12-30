import { useRouterGo } from "@snappy/app-router";

import type { SettingsShellProps } from "./SettingsShell";

export const useSettingsShellState = ({ back = false, ...rest }: SettingsShellProps) => {
  const go = useRouterGo();

  const goBack = () => {
    void go(-1);
  };

  return { back, goBack, ...rest };
};
