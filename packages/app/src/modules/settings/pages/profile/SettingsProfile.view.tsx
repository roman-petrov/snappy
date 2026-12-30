import { i } from "@snappy/intl";
import { CreditCard, KeyRound, LogOut, Mail } from "lucide-react";

import type { useSettingsProfileState } from "./SettingsProfile.state";

import { AppTags } from "../../../../AppTags";
import { t } from "../../../../core";
import { Routes } from "../../../../Routes";
import { SettingsCard, SettingsCardRow, SettingsCards, SettingsShell } from "../../components";

export type SettingsProfileViewProps = ReturnType<typeof useSettingsProfileState>;

export const SettingsProfileView = ({ balance, email, signOut }: SettingsProfileViewProps) => (
  <SettingsShell back title={t(`settings.profile.title`)}>
    <SettingsCards single>
      <SettingsCard>
        <SettingsCardRow bottom={email} disabled icon={<Mail size={15} />} text={t(`settings.profile.email`)} />
        <SettingsCardRow
          bottom={balance === undefined ? undefined : i.price(balance.balance)}
          icon={<CreditCard size={15} />}
          link={Routes.billing.topUp}
          tag={AppTags.billing.topUp.open}
          text={t(`settings.profile.balance`)}
        />
        <SettingsCardRow
          icon={<KeyRound size={15} />}
          link={Routes.settings.profile.password}
          text={t(`settings.profile.password.title`)}
        />
      </SettingsCard>
      <SettingsCard>
        <SettingsCardRow
          destructive
          icon={<LogOut size={15} />}
          onClick={signOut}
          tag={AppTags.settings.profile.signOut.click}
          text={t(`settings.profile.signOut`)}
        />
      </SettingsCard>
    </SettingsCards>
  </SettingsShell>
);
