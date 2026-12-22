// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelQwen38Max = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `medium`,
  name: `qwen3.8-max`,
});
