import { Languages } from "lucide-react";

import { Language, t } from "..";
import { IconButton } from "./IconButton";

export const IconButtonLocale = () => (
  <IconButton icon={Languages} onClick={Language.toggle} tip={t(`localeSwitcher`)} />
);
