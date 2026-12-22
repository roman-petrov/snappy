// cspell:disable
import { ModelChat, ModelDeepSeek } from "../../core-model";

export const AiModelDeepseekV41Flash1214 = ModelChat({
  behavior: ModelDeepSeek,
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `low`,
  name: `deepseek-v4.1-flash-1214`,
});
