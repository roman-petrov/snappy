// cspell:disable
import { ModelSpeech } from "../../core-model";

export const AiModelGptTranscribe = ModelSpeech({
  capabilities: { input: [`audio`], output: [`text`] },
  name: `gpt-transcribe`,
});
