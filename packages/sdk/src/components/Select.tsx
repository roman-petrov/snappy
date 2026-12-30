import type { ReactNode } from "react";

import { useSelectState } from "./Select.state";
import { SelectView } from "./Select.view";

export type SelectGroup = { label?: string; options: readonly SelectOption[] };

export type SelectOption = { description?: string; disabled?: boolean; id: string; label: string };

export type SelectProps = {
  ariaLabel: string;
  cn?: string;
  disabled?: boolean;
  groups: readonly SelectGroup[];
  icon?: ReactNode;
  id?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  value: string;
  variant?: `field` | `ghost`;
};

export const Select = (props: SelectProps) => <SelectView {...useSelectState(props)} />;
