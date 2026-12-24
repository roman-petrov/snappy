import { Language } from "@snappy/ui";
import { useMemo } from "react";

import { Catalog } from "../../snappy/catalog";

export const useStudioArchiveState = () => {
  const locale = Language.locale();
  const groups = useMemo(() => Catalog.grouped(Catalog.cards(locale)), [locale]);

  return { groups };
};

export type StudioArchiveState = ReturnType<typeof useStudioArchiveState>;
