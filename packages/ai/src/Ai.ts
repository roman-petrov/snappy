import type { AiHttpConfig } from "./AiHttp";
import type { AiChatModel, AiImageModel, AiSpeechModel, CatalogChat, CatalogImage, CatalogSpeech } from "./core-model";
import type { AiModelEntry } from "./core-model/Entry";

import { AiAudio } from "./AiAudio";
import { AiChat } from "./AiChat";
import { AiImages } from "./AiImages";
import { AiModelFallback } from "./AiModel";
import { AiTunnel } from "./AiTunnel";
import { AiModelChatCatalog, AiModelImageCatalog, AiModelSpeechCatalog } from "./models";

export type AiConnectionOptions = AiKeyPart | AiUrlPart;

export type AiDefaults = {
  chat: AiChatModel;
  image: AiImageModel;
  speech: AiSpeechModel;
  vision: AiChatModel;
  webSearch: AiChatModel;
};

export type AiKeyPart = { aiTunnelKey: string };

export type AiOptions = AiConnectionOptions;

export type AiUrlPart = { url: string };

const pick = <Entry extends AiModelEntry>(entries: readonly Entry[], fallback: Entry, modelId: string): Entry =>
  entries.find(entry => entry.matches(modelId)) ?? fallback;

const chatModel = (http: AiHttpConfig, catalog: CatalogChat): AiChatModel => ({
  ...catalog,
  completions: input => AiChat.completion(http, catalog, input),
});

const imageModel = (http: AiHttpConfig, catalog: CatalogImage): AiImageModel => ({
  ...catalog,
  edit: async input => AiImages.edit(http, catalog.name, input),
  generate: async input => AiImages.generate(http, catalog.name, input),
});

const speechModel = (http: AiHttpConfig, catalog: CatalogSpeech): AiSpeechModel => ({
  ...catalog,
  transcribe: async input => AiAudio.transcription(http, catalog, input),
});

export const Ai = (options: AiOptions) => {
  const http: AiHttpConfig =
    `url` in options
      ? { apiKey: `none`, baseUrl: AiTunnel.baseUrl(options.url) }
      : { apiKey: options.aiTunnelKey, baseUrl: AiTunnel.baseUrl() };

  const defaults: AiDefaults = {
    chat: chatModel(http, AiModelFallback.chat),
    image: imageModel(http, AiModelFallback.image),
    speech: speechModel(http, AiModelFallback.speechRecognition),
    vision: chatModel(http, AiModelFallback.vision),
    webSearch: chatModel(http, AiModelFallback.webSearch),
  };

  return {
    chat: (modelId: string) => chatModel(http, pick(AiModelChatCatalog, AiModelFallback.chat, modelId)),
    defaults,
    image: (modelId: string) => imageModel(http, pick(AiModelImageCatalog, AiModelFallback.image, modelId)),
    speech: (modelId: string) =>
      speechModel(http, pick(AiModelSpeechCatalog, AiModelFallback.speechRecognition, modelId)),
    vision: (modelId: string) => chatModel(http, pick(AiModelChatCatalog, AiModelFallback.vision, modelId)),
    webSearch: (modelId: string) => chatModel(http, pick(AiModelChatCatalog, AiModelFallback.webSearch, modelId)),
  };
};

export type Ai = ReturnType<typeof Ai>;
