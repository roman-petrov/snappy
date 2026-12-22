// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGemini4Carbon = ModelChat({
  capabilities: { input: [`text`, `image`, `audio`], output: [`text`], webSearch: true },
  cost: `high`,
  name: `gemini-4-carbon`,
});
