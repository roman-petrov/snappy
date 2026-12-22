// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelQwen4Max = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `medium`,
  name: `qwen4-max`,
});
