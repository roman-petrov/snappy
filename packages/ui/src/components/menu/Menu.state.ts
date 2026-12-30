import type { MenuProps } from "./Menu";

export const useMenuState = ({ actions, close }: MenuProps) => {
  const items = actions.map(action => {
    const { key } = action;

    const onClick = () => {
      action.onClick?.();
      close?.();
    };

    return { action, key, onClick };
  });

  return { items };
};
