// cspell:disable
import { ModelChat, ModelDeepSeek } from "../../core-model";

export const AiModelDeepseekV4Pro0813 = ModelChat({
  behavior: ModelDeepSeek,
  capabilities: { input: [`text`], output: [`text`] },
  cost: `low`,
  name: `deepseek-v4-pro-0813`,
});
