import type { MouseEventHandler, RefObject } from "react";

import { IconButton, SystemButtons } from "@snappy/ui";
import { Menu, X } from "lucide-react";
import { createPortal } from "react-dom";

import { AppTags } from "../AppTags";
import { t } from "../locales";
import { PaperButton } from "./PaperButton";
import styles from "./SiteHeaderMenu.module.scss";
import { SiteHeaderMenuLink } from "./SiteHeaderMenuLink";

export type SiteHeaderMenuProps = {
  close: () => void;
  followSection: MouseEventHandler<HTMLElement>;
  links: readonly string[];
  menuButtonRef: RefObject<HTMLSpanElement | null>;
  menuId: string;
  open: boolean;
  openMenu: () => void;
  panelRef: RefObject<HTMLDialogElement | null>;
};

export const SiteHeaderMenu = ({
  close,
  followSection,
  links,
  menuButtonRef,
  menuId,
  open,
  openMenu,
  panelRef,
}: SiteHeaderMenuProps) => (
  <>
    <span className={styles.burger} ref={menuButtonRef}>
      <IconButton
        ariaControls={open ? menuId : undefined}
        ariaExpanded={open}
        icon={Menu}
        onClick={openMenu}
        tip={t(`nav.menu`)}
      />
    </span>
    {open
      ? createPortal(
          <div className={styles.menu}>
            <div className={styles.backdrop} onClick={close} role="presentation" />
            <dialog
              aria-label={t(`nav.menu`)}
              aria-modal="true"
              className={styles.panel}
              id={menuId}
              open
              ref={panelRef}
            >
              <div className={styles.panelHead}>
                <SystemButtons />
                <IconButton icon={X} onClick={close} tip={t(`nav.close`)} />
              </div>
              <nav className={styles.panelNav} onClickCapture={followSection}>
                {links.map(key => (
                  <SiteHeaderMenuLink key={key} link={{ href: `/#${key}` }} text={t(`nav.${key}`)} />
                ))}
              </nav>
              <div className={styles.panelActions}>
                <PaperButton large link={{ href: `/app` }} tag={AppTags.site.cta.start} text={t(`cta.button`)} />
                <PaperButton
                  link={{ href: `/download/snappy.apk` }}
                  tag={AppTags.site.download.android.click}
                  text={t(`hero.android`)}
                  variant="paper"
                />
              </div>
            </dialog>
          </div>,
          document.body,
        )
      : undefined}
  </>
);
