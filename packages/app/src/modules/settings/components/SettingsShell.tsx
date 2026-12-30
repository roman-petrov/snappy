import type { ReactNode } from "react";

import { useSettingsShellState } from "./SettingsShell.state";
import { SettingsShellView } from "./SettingsShell.view";

export type SettingsShellProps = {
  back?: boolean;
  children: ReactNode;
  lead?: string;
  title: string;
  trailing?: ReactNode;
};

export const SettingsShell = (props: SettingsShellProps) => <SettingsShellView {...useSettingsShellState(props)} />;
