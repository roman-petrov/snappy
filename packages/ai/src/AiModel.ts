import {
  AiModelChatCatalog,
  AiModelDeepseekV4Flash,
  AiModelGemini35Flash,
  AiModelGpt4oMiniTranscribe,
  AiModelGptImage1Mini,
  AiModelImageCatalog,
  AiModelSpeechCatalog,
} from "./models";

const items = [...AiModelChatCatalog, ...AiModelImageCatalog, ...AiModelSpeechCatalog].map(
  ({ capabilities, cost, name, source, type }) => ({ capabilities, cost, name, source, type }),
);

const fallback = {
  chat: AiModelDeepseekV4Flash,
  image: AiModelGptImage1Mini,
  speechRecognition: AiModelGpt4oMiniTranscribe,
  vision: AiModelGemini35Flash,
  webSearch: AiModelGemini35Flash,
} as const;

export const AiModels = { fallback, items };
