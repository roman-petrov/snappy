import {
  AiModelChatCatalog,
  AiModelDeepseekV41Flash1214,
  AiModelGeminiHelium,
  AiModelGpt4oMiniTranscribe,
  AiModelGptImage26Flare,
  AiModelImageCatalog,
  AiModelSpeechCatalog,
} from "./models";

const items = [...AiModelChatCatalog, ...AiModelImageCatalog, ...AiModelSpeechCatalog].map(
  ({ capabilities, cost, name, source, type }) => ({ capabilities, cost, name, source, type }),
);

const fallback = {
  chat: AiModelDeepseekV41Flash1214,
  image: AiModelGptImage26Flare,
  speechRecognition: AiModelGpt4oMiniTranscribe,
  vision: AiModelGeminiHelium,
  webSearch: AiModelGeminiHelium,
} as const;

export const AiModels = { fallback, items };
