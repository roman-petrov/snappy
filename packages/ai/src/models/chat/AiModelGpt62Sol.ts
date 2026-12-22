// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGpt62Sol = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `medium`,
  name: `gpt-6.2-sol`,
});
