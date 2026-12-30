import { Email } from "@snappy/core";
import { Mail } from "lucide-react";

import { AppConfig } from "../../../AppConfig";
import { t } from "../../../core";
import styles from "./SettingsFeedback.module.scss";
import { SettingsRow } from "./SettingsRow";

export const SettingsFeedback = () => (
  <SettingsRow icon={<Mail size={15} />}>
    <span className={styles.text}>
      <span className={styles.hint}>{t(`settings.feedback.hint`)}</span>
      <a className={styles.link} href={Email.mailto(AppConfig.supportEmail)}>
        {AppConfig.supportEmail}
      </a>
    </span>
  </SettingsRow>
);
