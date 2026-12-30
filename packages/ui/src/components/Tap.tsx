import type { TagProp } from "@snappy/browser";
import type { Vibrate } from "@snappy/platform";
import type { AriaAttributes, ReactNode, Ref } from "react";

import { useTapState } from "./Tap.state";
import { TapView } from "./Tap.view";

export type TapLinkExternal = { href: string; rel?: string; target?: string };

export type TapProps = TagProp & {
  ariaChecked?: boolean;
  ariaControls?: string;
  ariaCurrent?: AriaAttributes[`aria-current`];
  ariaExpanded?: boolean;
  ariaHidden?: boolean;
  ariaKeyShortcuts?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaPressed?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
  children: ReactNode;
  cn?: string;
  customTip?: boolean;
  disabled?: boolean;
  keepFocus?: boolean;
  link?: string | TapLinkExternal;
  onClick?: () => void;
  role?: `checkbox` | `switch`;
  submit?: boolean;
  tabIndex?: number;
  tip?: string;
  vibrate?: Vibrate;
};

export const Tap = (props: TapProps) => <TapView {...useTapState(props)} />;
