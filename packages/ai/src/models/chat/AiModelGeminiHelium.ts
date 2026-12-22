// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGeminiHelium = ModelChat({
  capabilities: { input: [`text`, `image`, `audio`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `gemini-helium`,
});
