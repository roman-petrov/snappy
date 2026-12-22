// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGlm53Flash = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `low`,
  name: `glm-5.3-flash`,
});
