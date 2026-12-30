import { Password } from "@snappy/core";

import type { NewPasswordInputProps } from "./NewPasswordInput";

import { useToggle } from "../hooks";

export const useNewPasswordInputState = ({
  autoComplete = `new-password`,
  onChange,
  value,
  ...rest
}: NewPasswordInputProps) => {
  const [visible, toggleVisible] = useToggle(false);
  const strength = Password.strength(value);
  const generatePassword = () => onChange?.(Password.generate());

  return { ...rest, autoComplete, generatePassword, onChange, strength, toggleVisible, value, visible };
};
