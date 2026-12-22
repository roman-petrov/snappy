// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelClaudeFable52 = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `high`,
  name: `claude-fable-5.2`,
});
