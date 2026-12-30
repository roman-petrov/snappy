import type { TaskModels } from "@snappy/tasks";

import { AiConstants, type AiImageQuality, type AiReasoningChoice } from "@snappy/ai";
import { AiModelChoice, type EnabledModels, type ModelChoices, type ModelPurpose } from "@snappy/ai/model";

type ModelSettings = {
  enabledModels?: EnabledModels;
  llmChatModel?: string;
  llmImageModel?: string;
  llmImageQuality?: AiImageQuality;
  llmReasoningEffort?: AiReasoningChoice;
  llmSpeechRecognitionModel?: string;
  llmVisionModel?: string;
  llmWebSearchModel?: string;
};

const preferenceKey = {
  chat: `llmChatModel`,
  image: `llmImageModel`,
  speechRecognition: `llmSpeechRecognitionModel`,
  vision: `llmVisionModel`,
  webSearch: `llmWebSearchModel`,
} as const;

const resolveModel = (...values: readonly (null | string | undefined)[]) =>
  values.find(value => value !== undefined && value !== null && value !== ``) ?? ``;

const enabledFromSettings = (settings: ModelSettings | undefined): EnabledModels =>
  AiModelChoice.normalizeEnabled(settings?.enabledModels);

const modelsFromSettings = (settings: ModelSettings | undefined): ModelChoices => {
  const enabled = enabledFromSettings(settings);

  return Object.fromEntries(
    AiModelChoice.purposes.flatMap(purpose =>
      AiModelChoice.entry({ enabled, preference: settings?.[preferenceKey[purpose]], purpose }),
    ),
  );
};

const modelsFromTask = (
  taskModels: TaskModels | undefined,
  chat: null | string | undefined,
  settings: ModelSettings | undefined,
) => {
  const fallback = modelsFromSettings(settings);

  return { ...fallback, ...taskModels, chat: resolveModel(taskModels?.chat, chat, fallback.chat) || undefined };
};

const preferencePatch = (purpose: ModelPurpose, id: string) => ({ [preferenceKey[purpose]]: id });

const imageQualityOf = (settings: ModelSettings | undefined) =>
  settings?.llmImageQuality ?? AiConstants.defaults.imageQuality;

const reasoningOf = (settings: ModelSettings | undefined) =>
  settings?.llmReasoningEffort ?? AiConstants.defaults.reasoningEffort;

export const WorkspaceModel = {
  enabledFromSettings,
  imageQualityOf,
  modelsFromSettings,
  modelsFromTask,
  preferencePatch,
  reasoningOf,
  resolveModel,
};
