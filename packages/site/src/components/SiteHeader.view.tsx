import { SystemButtons } from "@snappy/ui";
import { ArrowUpRight } from "lucide-react";

import type { useSiteHeaderState } from "./SiteHeader.state";

import { AppTags } from "../AppTags";
import { t } from "../locales";
import { PaperButton } from "./PaperButton";
import styles from "./SiteHeader.module.scss";
import { SiteHeaderMenu } from "./SiteHeaderMenu";
import { SiteHeaderNav } from "./SiteHeaderNav";

export type SiteHeaderViewProps = ReturnType<typeof useSiteHeaderState>;

export const SiteHeaderView = ({
  close,
  followSection,
  menuButtonRef,
  menuId,
  open,
  openMenu,
  panelRef,
}: SiteHeaderViewProps) => {
  const links = [`how`, `can`, `tasks`, `pricing`] as const;

  return (
    <header className={styles.root}>
      <SiteHeaderNav followSection={followSection} links={links} />
      <div className={styles.actions}>
        <span className={styles.system}>
          <SystemButtons />
        </span>
        <PaperButton icon={ArrowUpRight} link={{ href: `/app` }} tag={AppTags.site.cta.start} text={t(`nav.cta`)} />
        <SiteHeaderMenu
          close={close}
          followSection={followSection}
          links={links}
          menuButtonRef={menuButtonRef}
          menuId={menuId}
          open={open}
          openMenu={openMenu}
          panelRef={panelRef}
        />
      </div>
    </header>
  );
};
