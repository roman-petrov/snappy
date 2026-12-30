import { Link, SafeArea, Tap, Text } from "@snappy/ui";
import { X } from "lucide-react";

import type { useCookieBannerState } from "./CookieBanner.state";

import { AppTags } from "../AppTags";
import { t } from "../locales";
import styles from "./CookieBanner.module.scss";
import { PaperButton } from "./PaperButton";

export type CookieBannerViewProps = ReturnType<typeof useCookieBannerState>;

export const CookieBannerView = ({ accept, dismiss, visible }: CookieBannerViewProps) =>
  visible ? (
    <>
      <div aria-hidden className={styles.spacer} />
      <SafeArea bottom cn={styles.root}>
        <div className={styles.panel}>
          <div className={styles.message}>
            <Text as="p" cn={styles.text} text={t(`cookieBanner.text`)} typography="caption" />
            <Link cn={styles.more} link={{ href: `/privacy` }} text={t(`cookieBanner.more`)} />
          </div>
          <div className={styles.accept}>
            <PaperButton onClick={accept} tag={AppTags.site.cookie.accept} text={t(`cookieBanner.accept`)} />
          </div>
          <Tap ariaLabel={t(`cookieBanner.dismiss`)} cn={styles.dismiss} onClick={dismiss}>
            <X size={16} />
          </Tap>
        </div>
      </SafeArea>
    </>
  ) : undefined;
