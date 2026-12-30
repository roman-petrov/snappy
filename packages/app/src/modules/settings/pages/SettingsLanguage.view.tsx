import { Languages, Monitor } from "lucide-react";

import type { useSettingsLanguageState } from "./SettingsLanguage.state";

import { t } from "../../../core";
import { SettingsOptionList, SettingsShell } from "../components";

export type SettingsLanguageViewProps = ReturnType<typeof useSettingsLanguageState>;

export const SettingsLanguageView = (props: SettingsLanguageViewProps) => (
  <SettingsShell back title={t(`settings.language.title`)}>
    <SettingsOptionList
      {...props}
      options={[
        { icon: <Languages size={15} />, label: t(`settings.language.ru`), value: `ru` },
        { icon: <Languages size={15} />, label: t(`settings.language.en`), value: `en` },
        { icon: <Monitor size={15} />, label: t(`settings.language.system`), value: `system` },
      ]}
    />
  </SettingsShell>
);
