// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGpt61Terra = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `gpt-6.1-terra`,
});
