// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelGlm54 = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `medium`,
  name: `glm-5.4`,
});
