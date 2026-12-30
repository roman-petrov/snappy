import { SwitchDisplay } from "@snappy/ui";

import { SettingsCardRow } from "./SettingsCardRow";
import styles from "./SettingsModelRow.module.scss";

export type SettingsModelRowProps = {
  description: string;
  disabled?: boolean;
  enabled: boolean;
  error?: string;
  onToggle: () => void;
  title: string;
};

export const SettingsModelRow = ({
  description,
  disabled = false,
  enabled,
  error,
  onToggle,
  title,
}: SettingsModelRowProps) => (
  <SettingsCardRow
    aria-checked={enabled}
    bottom={
      <>
        <span>{description}</span>
        {error === undefined ? undefined : (
          <span className={styles.error} role="alert">
            {error}
          </span>
        )}
      </>
    }
    disabled={disabled}
    onClick={onToggle}
    right={<SwitchDisplay checked={enabled} disabled={disabled} />}
    role="switch"
    text={title}
    wrap
  />
);
