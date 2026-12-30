import { type KeyboardEvent, useId } from "react";

import type { InputProps } from "./Input";

export const useInputState = ({ disabled = false, invalid = false, onEnter, ...props }: InputProps) => {
  const id = useId();

  const handleKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (onEnter !== undefined && event.key === `Enter` && !event.nativeEvent.isComposing) {
      event.preventDefault();
      onEnter();
    }
  };

  return { ...props, disabled, handleKey, id, invalid };
};
