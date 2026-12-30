import { type KeyboardEvent, useState } from "react";

const middle = 50;
const max = 100;
const step = 5;
const clamp = (n: number) => Math.round(Math.min(max, Math.max(0, n)));

export const useComparison = () => {
  const [selected, setSelected] = useState<string>();
  const [position, setPosition] = useState(middle);
  const [compare, setCompare] = useState(false);

  const key = (event: KeyboardEvent<HTMLElement>) => {
    const targets: Record<string, number> = {
      ArrowDown: position - step,
      ArrowLeft: position - step,
      ArrowRight: position + step,
      ArrowUp: position + step,
      End: max,
      Home: 0,
    };

    const to = targets[event.key];
    if (typeof to === `number`) {
      event.preventDefault();
      setPosition(clamp(to));
    }
  };

  const latest = () => {
    setSelected(undefined);
    setCompare(false);
  };

  return {
    compare,
    key,
    latest,
    position,
    select: setSelected,
    selected,
    setPosition,
    toggle: () => {
      setPosition(middle);
      setCompare(!compare);
    },
  };
};
