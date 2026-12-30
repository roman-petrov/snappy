import { useStoreValue } from "@snappy/store";
import { Moon, Sun } from "lucide-react";

import { $theme, t, Theme } from "..";
import { IconButton } from "./IconButton";

export const IconButtonTheme = () => (
  <IconButton icon={useStoreValue($theme) === `dark` ? Moon : Sun} onClick={Theme.toggle} tip={t(`themeToggle`)} />
);
