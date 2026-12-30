import {
  Settings,
  SettingsAiTunnel,
  SettingsLanguage,
  SettingsModelsChat,
  SettingsModelsImage,
  SettingsModelsSpeech,
  SettingsModelsVision,
  SettingsModelsWebSearch,
  SettingsPlugins,
  SettingsProfile,
  SettingsProfilePassword,
  SettingsTheme,
} from "./pages";

export const SettingsRoutes = {
  aiTunnel: { page: SettingsAiTunnel, path: `settings/ai-tunnel` },
  language: { page: SettingsLanguage, path: `settings/language` },
  models: {
    chat: { page: SettingsModelsChat, path: `settings/models/chat` },
    image: { page: SettingsModelsImage, path: `settings/models/image` },
    speech: { page: SettingsModelsSpeech, path: `settings/models/speech` },
    vision: { page: SettingsModelsVision, path: `settings/models/vision` },
    webSearch: { page: SettingsModelsWebSearch, path: `settings/models/web-search` },
  },
  plugins: { page: SettingsPlugins, path: `settings/plugins` },
  profile: {
    password: { page: SettingsProfilePassword, path: `settings/profile/password` },
    root: { page: SettingsProfile, path: `settings/profile` },
  },
  root: { page: Settings, path: `settings` },
  theme: { page: SettingsTheme, path: `settings/theme` },
} as const;
