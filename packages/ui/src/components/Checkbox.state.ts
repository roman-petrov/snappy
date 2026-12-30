import { useId } from "react";

import type { CheckboxProps } from "./Checkbox";

import { useToggleHaptic } from "../hooks";

export const useCheckboxState = ({ checked = false, children, cn, onChange, ...tapProps }: CheckboxProps) => {
  const { disabled = false, onClick, ...restTap } = tapProps;
  const labelId = useId();

  useToggleHaptic(checked, disabled);

  const onActivate = () => {
    onClick?.();
    onChange?.(!checked);
  };

  return {
    checked,
    children,
    cn,
    disabled,
    labelId,
    onActivate,
    tapProps: {
      ...restTap,
      ariaChecked: checked,
      ariaLabelledBy: children === undefined ? restTap.ariaLabelledBy : labelId,
      disabled,
      role: `checkbox` as const,
    },
  };
};
