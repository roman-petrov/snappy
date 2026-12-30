import { _ } from "@snappy/core";
import { Tap } from "@snappy/ui";
import { Menu, PanelLeftClose, PanelLeftOpen, Plus, X } from "lucide-react";

import type { useAppShellState } from "./AppShell.state";

import { tUi } from "../locales/WorkspaceLocale";
import styles from "./AppShell.module.scss";
import { PaperPlane } from "./PaperPlane";

export type AppShellViewProps = ReturnType<typeof useAppShellState>;

export const AppShellView = ({
  children,
  closeSidebar,
  compact,
  contentClassName,
  desktop,
  drawer,
  keyboardInset,
  mainId,
  menuButtonRef,
  open,
  openSidebar,
  settingsTab,
  showMobileNav,
  showTopbar,
  sidebarContent,
  sidebarId,
  sidebarOpen,
  sidebarRef,
  sidebarVisible,
  tabs,
  title,
  toggleCompact,
  trailing,
}: AppShellViewProps) => (
  <div
    className={styles.shell}
    data-app-shell=""
    data-compact={compact || undefined}
    data-drawer={!showMobileNav || undefined}
    style={keyboardInset > 0 ? { height: `calc(100dvh - ${keyboardInset}px)` } : undefined}
  >
    <a className={styles.skip} href={`#${mainId}`}>
      {tUi(`skipContent`)}
    </a>
    {drawer && sidebarOpen ? (
      <Tap ariaLabel={tUi(`closeMenu`)} cn={styles.scrim} onClick={closeSidebar}>
        {undefined}
      </Tap>
    ) : undefined}

    <aside
      aria-hidden={!sidebarVisible}
      className={styles.sidebar}
      data-open={sidebarOpen || undefined}
      id={sidebarId}
      inert={!sidebarVisible}
      ref={sidebarRef}
    >
      <div className={styles.sidebarHead}>
        <Tap ariaLabel="snappy." cn={styles.brand} onClick={() => open(`/`)}>
          <PaperPlane />
          <span>
            snappy<span className={styles.brandDot}>.</span>
          </span>
        </Tap>
        {desktop ? (
          <Tap
            ariaExpanded={!compact}
            ariaLabel={compact ? tUi(`expandSidebar`) : tUi(`collapseSidebar`)}
            cn={styles.collapse}
            onClick={toggleCompact}
          >
            {compact ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
          </Tap>
        ) : undefined}
        {drawer ? (
          <Tap ariaLabel={tUi(`closeMenu`)} cn={styles.sidebarClose} onClick={closeSidebar}>
            <X size={15} />
          </Tap>
        ) : undefined}
      </div>

      <nav aria-label={tUi(`primaryNavigation`)} className={styles.sideNav}>
        {tabs.map(item => {
          const Icon = item.icon;

          return (
            <Tap ariaCurrent={item.current} cn={styles.sideLink} key={item.id} onClick={item.open}>
              <Icon size={19} />
              <span>{tUi(item.id)}</span>
            </Tap>
          );
        })}
      </nav>

      {compact ? undefined : sidebarContent}
      <div className={styles.sideBottom}>
        <Tap ariaCurrent={settingsTab.current} cn={styles.sideLink} onClick={settingsTab.open}>
          <settingsTab.icon size={19} />
          <span>{tUi(settingsTab.id)}</span>
        </Tap>
      </div>
    </aside>

    <div className={styles.main}>
      {showTopbar ? (
        <header className={styles.topbar}>
          {drawer ? (
            <Tap
              ariaControls={sidebarId}
              ariaExpanded={sidebarOpen}
              ariaLabel={tUi(`openMenu`)}
              buttonRef={menuButtonRef}
              cn={styles.menuButton}
              onClick={openSidebar}
            >
              <Menu size={19} />
            </Tap>
          ) : undefined}
          <div className={styles.topbarTitle}>{title}</div>
          {trailing === undefined ? undefined : <div className={styles.topbarActions}>{trailing}</div>}
        </header>
      ) : undefined}
      <div
        className={_.cn(styles.content, contentClassName)}
        data-app-main=""
        id={mainId}
        inert={drawer ? sidebarOpen : undefined}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>

    {showMobileNav ? (
      <nav aria-label={tUi(`mobileNavigation`)} className={styles.mobileNav}>
        {[...tabs, settingsTab].map(item => {
          const Icon = item.icon;

          return (
            <Tap ariaCurrent={item.current} cn={styles.mobileLink} key={item.id} onClick={item.open}>
              <Icon size={18} />
              <span>{tUi(item.id)}</span>
            </Tap>
          );
        })}
        <Tap ariaLabel={tUi(`newTask`)} cn={styles.mobileCompose} onClick={() => open(`/#composer`)}>
          <Plus size={22} />
        </Tap>
      </nav>
    ) : undefined}
  </div>
);
