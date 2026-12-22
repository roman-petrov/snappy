// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelClaudeSonnet56 = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `claude-sonnet-5.6`,
});
