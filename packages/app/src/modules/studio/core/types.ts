/* eslint-disable @typescript-eslint/naming-convention, unicorn/filename-case */
import type { AiChatMessage } from "@snappy/ai";

export type StudioActionItem = { disabled?: boolean; emoji?: string; id: string; label: string; primary?: boolean };

export type StudioAiContext = {
  attachments: StudioAttachment[];
  contexts: StudioContextItem[];
  messages?: AiChatMessage[];
  preferences: StudioPreference[];
  profile: StudioProfile;
};

export type StudioAsset = {
  description?: string;
  height?: number;
  id: string;
  kind: `image` | `svg`;
  label: string;
  meta?: string[];
  prompt?: string;
  selected?: boolean;
  src?: string;
  svg?: string;
  width?: number;
};

export type StudioAttachment = {
  dataUrl: string;
  height?: number;
  id: string;
  kind: `data` | `image` | `text`;
  mime: string;
  name: string;
  size?: number;
  text?: string;
  width?: number;
};

export type StudioBlock =
  | { accept: `data` | `image`; action: string; description: string; id: string; title: string; type: `upload` }
  | { action: string; colors: StudioColor[]; id: string; label?: string; selected?: string; type: `swatches` }
  | {
      action: string;
      custom?: boolean;
      hint?: string;
      id: string;
      options: StudioChoiceOption[];
      prompt: string;
      resolved?: string;
      type: `choice`;
      value?: string;
    }
  | { action?: string; hint?: string; id: string; items: StudioActionItem[]; type: `actions` }
  | { action?: string; hint?: string; id: string; items: StudioAsset[]; type: `gallery` }
  | { after: StudioAsset; before: StudioAsset; id: string; type: `compare` }
  | {
      badge?: string;
      caveats?: string[];
      chart?: StudioChartSpec;
      id: string;
      insights: string[];
      summary: string;
      table?: StudioTableSpec;
      title: string;
      type: `report`;
    }
  | { columns: string[]; id: string; note?: string; rows: (number | string)[][]; title?: string; type: `table` }
  | { id: string; items: StudioCard[]; type: `cards` }
  | { id: string; items: StudioMemorySuggestion[]; title?: string; type: `memory` }
  | { id: string; items: StudioSource[]; type: `sources` }
  | { id: string; items: { label: string; value: string }[]; title?: string; type: `spec` }
  | { id: string; subtitle?: string; title: string; type: `heading` }
  | { id: string; text: string; tone?: `info` | `success` | `warning`; type: `status` }
  | { id: string; text: string; tone?: `muted`; type: `text` };

export type StudioCard = {
  badge?: string;
  color?: string;
  description?: string;
  emoji?: string;
  href?: string;
  id: string;
  image?: string;
  meta?: string[];
  subtitle?: string;
  title: string;
  url?: string;
};

export type StudioChartKind = `bar` | `donut` | `line`;

export type StudioChartSpec = {
  color?: string;
  data: { label: string; value: number }[];
  kind: StudioChartKind;
  subtitle?: string;
  title: string;
  unit?: string;
};

export type StudioChatData = { turns: StudioTurn[]; version: 1 };

export type StudioChatSummary = {
  createdAt: string;
  id: string;
  preview: string;
  scenario: string;
  title: string;
  updatedAt: string;
};

export type StudioChoiceOption = {
  description?: string;
  emoji?: string;
  id: string;
  label: string;
  swatches?: string[];
};

export type StudioColor = { colors?: string[]; hex: string; id?: string; name: string };

export type StudioContextItem = {
  content: string;
  createdAt: string;
  enabled: boolean;
  id: string;
  kind: `brand` | `image` | `taste` | `text`;
  src: string;
  title: string;
  updatedAt: string;
};

export type StudioMemorySuggestion = { category: string; key: string; label: string; value: string };

export type StudioPreference = {
  category: string;
  createdAt: string;
  id: string;
  key: string;
  label: string;
  updatedAt: string;
  value: string;
};

export type StudioProfile = { learning: boolean; style: StudioStyle };

export type StudioScenario = `analytics` | `ask` | `greeting` | `icon` | `interior` | `logo` | `memory`;

export type StudioSource = { note?: string; title: string; url: string };

export type StudioStyle = `balanced` | `expert` | `simple`;

export type StudioTableSpec = { columns: string[]; rows: (number | string)[][] };

export type StudioTurn = {
  attachments?: StudioAttachment[];
  blocks: StudioBlock[];
  createdAt: string;
  data?: Record<string, unknown>;
  error?: string;
  id: string;
  memories?: StudioMemorySuggestion[];
  memoryDecisions?: Record<string, `dismissed` | `saved`>;
  memoryDismissed?: boolean;
  prompt: string;
  scenario: StudioScenario;
  selected?: Record<string, string>;
  stage?: string;
  status: `error` | `ready` | `working`;
  suggestions?: string[];
  title: string;
  updatedAt: string;
};

export const SCENARIO_LABELS: Record<StudioScenario, string> = {
  analytics: `Аналитика`,
  ask: `Вопрос`,
  greeting: `Поздравление`,
  icon: `Иконка`,
  interior: `Интерьер`,
  logo: `Логотип`,
  memory: `Память`,
};

export const SCENARIO_EMOJI: Record<StudioScenario, string> = {
  analytics: `📊`,
  ask: `💬`,
  greeting: `🎁`,
  icon: `✨`,
  interior: `🛋️`,
  logo: `◈`,
  memory: `🧠`,
};
