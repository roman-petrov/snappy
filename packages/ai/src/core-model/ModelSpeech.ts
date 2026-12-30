import type { AiModelCapabilities, AiModelCost, AiSpeechTranscribeInput, AiSpeechTranscribeResult } from "../Types";
import type { AiModelEntry } from "./Entry";

import { ModelEntry } from "./ModelEntry";

export type AiSpeechModel = CatalogSpeech & {
  transcribe: (input: AiSpeechTranscribeInput) => Promise<AiSpeechTranscribeResult>;
};

export type CatalogSpeech = AiModelEntry & { type: `speech-recognition` };

export const ModelSpeech = (props: {
  capabilities: AiModelCapabilities;
  cost?: AiModelCost;
  name: string;
}): CatalogSpeech => ModelEntry.catalog(`speech-recognition`, props);
