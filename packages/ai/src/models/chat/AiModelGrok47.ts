// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGrok47 = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `grok-4.7`,
});
