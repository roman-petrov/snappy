import type { AiModelItem, AiModelRecord } from "./Types";

import { AiModelCopy } from "./AiModelCopy";
import {
  AiModelChatCatalog,
  AiModelDeepseekV41Flash1214,
  AiModelGeminiHelium,
  AiModelGpt4oMiniTranscribe,
  AiModelGptImage26Flare,
  AiModelImageCatalog,
  AiModelSpeechCatalog,
} from "./models";

const project = ({ capabilities, cost, name, source, type }: AiModelRecord): AiModelItem => {
  const copy = AiModelCopy[name];
  if (copy === undefined) {
    throw new Error(`ai_model_copy_missing`);
  }

  return {
    capabilities,
    ...(cost !== undefined && { cost }),
    description: copy.description,
    name,
    ...(copy.purposeDescription !== undefined && { purposeDescription: copy.purposeDescription }),
    source,
    title: copy.title,
    type,
  };
};

const items = [...AiModelChatCatalog, ...AiModelImageCatalog, ...AiModelSpeechCatalog].map(project);

export const AiModelFallback = {
  chat: AiModelDeepseekV41Flash1214,
  image: AiModelGptImage26Flare,
  speechRecognition: AiModelGpt4oMiniTranscribe,
  vision: AiModelGeminiHelium,
  webSearch: AiModelGeminiHelium,
};

const fallback = {
  chat: project(AiModelFallback.chat),
  image: project(AiModelFallback.image),
  speechRecognition: project(AiModelFallback.speechRecognition),
  vision: project(AiModelFallback.vision),
  webSearch: project(AiModelFallback.webSearch),
};

export const AiModels = { fallback, items };
