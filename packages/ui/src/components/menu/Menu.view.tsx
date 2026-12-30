import type { useMenuState } from "./Menu.state";

import styles from "./Menu.module.scss";
import { MenuButton } from "./MenuButton";

export type MenuViewProps = ReturnType<typeof useMenuState>;

export const MenuView = ({ items }: MenuViewProps) =>
  items.length === 0 ? undefined : (
    <div className={styles.panel}>
      <div className={styles.list}>
        {items.map(({ action, key, onClick }) => (
          <div className={styles.action} key={key}>
            <MenuButton {...action} onClick={onClick} />
          </div>
        ))}
      </div>
    </div>
  );
