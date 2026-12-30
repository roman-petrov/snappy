import type { AiModelCapabilities, AiModelCost, AiModelType } from "../Types";
import type { AiModelBehavior, AiModelEntry } from "./Entry";

import { Matches } from "./Matches";
import { ModelDefault } from "./ModelDefault";

type EntryProps = {
  behavior?: Partial<AiModelBehavior>;
  capabilities: AiModelCapabilities;
  cost?: AiModelCost;
  name: string;
};

const catalog = <Type extends AiModelType>(
  type: Type,
  { behavior, capabilities, cost, name }: EntryProps,
): AiModelEntry & { type: Type } => ({
  capabilities,
  ...(cost !== undefined && { cost }),
  matches: Matches.name(name),
  name,
  source: `ai-tunnel`,
  type,
  ...ModelDefault,
  ...behavior,
});

export const ModelEntry = { catalog };
