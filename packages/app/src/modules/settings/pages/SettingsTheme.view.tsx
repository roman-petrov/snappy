import { Check, Monitor, Moon, Sun } from "lucide-react";

import type { useSettingsThemeState } from "./SettingsTheme.state";

import { t } from "../../../core";
import { SettingsShell } from "../components";
import styles from "./SettingsTheme.module.scss";

export type SettingsThemeViewProps = ReturnType<typeof useSettingsThemeState>;
const themes = [
  { icon: Sun, value: `light` },
  { icon: Moon, value: `dark` },
  { icon: Monitor, value: `system` },
] as const;

const Preview = ({ dark }: { dark: boolean }) => (
  <span aria-hidden className={styles.preview} data-dark={dark || undefined}>
    <span className={styles.rail}>
      <i />
      <i />
      <i />
    </span>
    <span className={styles.board}>
      <i />
      <i />
      <i />
      <i />
    </span>
  </span>
);

export const SettingsThemeView = ({ select, value }: SettingsThemeViewProps) => (
  <SettingsShell back title={t(`settings.theme.title`)}>
    <fieldset aria-label={t(`settings.theme.title`)} className={styles.themes}>
      {themes.map(({ icon: Icon, value: mode }) => (
        <button aria-pressed={mode === value} key={mode} onClick={() => select(mode)} type="button">
          <span className={styles.sample}>
            <Preview dark={mode === `dark`} />
            {mode === `system` ? <Preview dark /> : undefined}
          </span>
          <span className={styles.label}>
            <Icon aria-hidden size={17} />
            {t(`settings.theme.${mode}`)}
            {mode === value ? <Check aria-label={t(`common.selected`)} size={17} strokeWidth={2.5} /> : undefined}
          </span>
        </button>
      ))}
    </fieldset>
  </SettingsShell>
);
