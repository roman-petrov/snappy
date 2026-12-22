// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGemini4Neon = ModelChat({
  capabilities: { input: [`text`, `image`, `audio`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `gemini-4-neon`,
});
