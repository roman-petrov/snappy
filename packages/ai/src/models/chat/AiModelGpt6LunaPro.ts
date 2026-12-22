// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGpt6LunaPro = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `low`,
  name: `gpt-6-luna-pro`,
});
