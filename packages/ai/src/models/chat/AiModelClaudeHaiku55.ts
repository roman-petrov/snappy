// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelClaudeHaiku55 = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`], webSearch: true },
  cost: `low`,
  name: `claude-haiku-5.5`,
});
