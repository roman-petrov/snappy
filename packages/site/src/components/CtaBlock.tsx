import { ArrowUpRight } from "lucide-react";

import { AppTags } from "../AppTags";
import { t } from "../locales";
import { PaperButton } from "./PaperButton";
import { PromoBlock } from "./PromoBlock";

export const CtaBlock = () => (
  <PromoBlock
    actions={
      <PaperButton
        icon={ArrowUpRight}
        large
        link={{ href: `/app` }}
        tag={AppTags.site.cta.start}
        text={t(`cta.button`)}
        variant="cream"
      />
    }
    bordered
    lead={t(`cta.lead`)}
    note={t(`cta.note`)}
    title={t(`cta.title`)}
    titleTypography="display"
  />
);
