import type { ReactNode } from "react";

import { useAppShellState } from "./AppShell.state";
import { AppShellView } from "./AppShell.view";

export type AppShellProps = {
  active: AppShellSection;
  children: ReactNode;
  contentClassName?: string;
  showMobileNav?: boolean;
  sidebarContent?: ReactNode;
  title?: ReactNode;
  trailing?: ReactNode;
};

export type AppShellSection = `projects` | `settings` | `works`;

export const AppShell = (props: AppShellProps) => <AppShellView {...useAppShellState(props)} />;
