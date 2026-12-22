// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelQwen38Flash = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `low`,
  name: `qwen3.8-flash`,
});
