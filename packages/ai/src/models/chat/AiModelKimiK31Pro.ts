// cspell:disable
import { ModelChat } from "../../core-model";

export const AiModelKimiK31Pro = ModelChat({
  capabilities: { input: [`text`, `image`], output: [`text`] },
  cost: `medium`,
  name: `kimi-k3.1-pro`,
});
