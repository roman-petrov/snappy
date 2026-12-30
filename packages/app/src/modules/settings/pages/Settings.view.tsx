import { Eye, Globe, Image, KeyRound, Languages, Layers, MessageCircle, Mic, Palette, User } from "lucide-react";

import type { useSettingsState } from "./Settings.state";

import { t } from "../../../core";
import { Routes } from "../../../Routes";
import { SettingsCard, SettingsCardRow, SettingsCards, SettingsFeedback, SettingsShell } from "../components";

export type SettingsViewProps = ReturnType<typeof useSettingsState>;

const availabilityText = (value: undefined | { enabled: number; total: number }) => {
  if (value === undefined) {
    return undefined;
  }
  if (value.enabled === 0) {
    return t(`settings.models.availability.disabled`);
  }

  return (
    <>
      {t(`settings.models.availability.enabled`, { enabled: value.enabled, total: value.total })}
      <progress aria-hidden max={value.total} value={value.enabled} />
    </>
  );
};

export const SettingsView = ({
  aiTunnelDirect,
  email,
  llmChatEnd,
  llmImageEnd,
  llmSpeechEnd,
  llmVisionEnd,
  llmWebSearchEnd,
  locale,
  theme,
}: SettingsViewProps) => (
  <SettingsShell title={t(`settings.title`)}>
    <SettingsCards overview>
      <SettingsCard title={t(`settings.accountGroup`)}>
        <SettingsCardRow
          bottom={email}
          icon={<User size={15} />}
          link={Routes.settings.profile.root}
          text={t(`settings.profile.title`)}
        />
        <SettingsFeedback />
      </SettingsCard>

      <SettingsCard title={t(`settings.systemGroup`)}>
        <SettingsCardRow
          bottom={t(`settings.theme.${theme}`)}
          icon={<Palette size={15} />}
          link={Routes.settings.theme}
          text={t(`settings.theme.title`)}
        />
        <SettingsCardRow
          bottom={t(`settings.language.${locale}`)}
          icon={<Languages size={15} />}
          link={Routes.settings.language}
          text={t(`settings.language.title`)}
        />
      </SettingsCard>

      <SettingsCard title={t(`settings.pluginsGroup`)}>
        <SettingsCardRow
          bottom={t(`settings.plugins.subtitle`)}
          icon={<Layers size={15} />}
          link={Routes.settings.plugins}
          text={t(`settings.plugins.title`)}
        />
      </SettingsCard>

      <SettingsCard lead={t(`settings.models.availability.lead`)} title={t(`settings.modelsGroup`)}>
        <SettingsCardRow
          bottom={
            aiTunnelDirect === undefined
              ? undefined
              : t(aiTunnelDirect ? `settings.aiTunnel.mode.direct` : `settings.aiTunnel.mode.proxy`)
          }
          icon={<KeyRound size={15} />}
          link={Routes.settings.aiTunnel}
          text={t(`settings.aiTunnel.title`)}
        />
        <SettingsCardRow
          bottom={availabilityText(llmChatEnd)}
          icon={<MessageCircle size={15} />}
          link={Routes.settings.models.chat}
          text={t(`settings.models.chat.title`)}
        />
        <SettingsCardRow
          bottom={availabilityText(llmImageEnd)}
          icon={<Image size={15} />}
          link={Routes.settings.models.image}
          text={t(`settings.models.image.title`)}
        />
        <SettingsCardRow
          bottom={availabilityText(llmVisionEnd)}
          icon={<Eye size={15} />}
          link={Routes.settings.models.vision}
          text={t(`settings.models.vision.title`)}
        />
        <SettingsCardRow
          bottom={availabilityText(llmWebSearchEnd)}
          icon={<Globe size={15} />}
          link={Routes.settings.models.webSearch}
          text={t(`settings.models.webSearch.title`)}
        />
        <SettingsCardRow
          bottom={availabilityText(llmSpeechEnd)}
          icon={<Mic size={15} />}
          link={Routes.settings.models.speech}
          text={t(`settings.models.speech.title`)}
        />
      </SettingsCard>
    </SettingsCards>
  </SettingsShell>
);
