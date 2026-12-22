// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGpt63Astra = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `high`,
  name: `gpt-6.3-astra`,
});
