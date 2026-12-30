import type { useTabsState } from "./Tabs.state";

import styles from "./Tabs.module.scss";

export type TabsViewProps<T extends string> = ReturnType<typeof useTabsState<T>>;

export const TabsView = <T extends string>({
  choose,
  disabled,
  handleTabKey,
  items,
  listRole,
  stretch,
}: TabsViewProps<T>) => (
  <div className={styles.tabs} data-stretch={stretch || undefined} role={listRole}>
    {items.map(item => (
      <button
        aria-pressed={item.pressed}
        aria-selected={item.selected}
        className={styles.tab}
        disabled={disabled}
        key={item.value}
        onClick={() => choose(item.value)}
        onKeyDown={event => handleTabKey(event, item.value)}
        ref={item.setTabNode}
        role={item.role}
        tabIndex={item.tabIndex}
        title={item.title}
        type="button"
      >
        {item.label}
      </button>
    ))}
  </div>
);
