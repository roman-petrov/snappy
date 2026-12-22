// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGemini4Hydrogen = ModelChat({
  capabilities: { input: [`text`, `image`, `audio`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `gemini-4-hydrogen`,
});
