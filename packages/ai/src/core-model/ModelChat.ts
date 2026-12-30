import type { AiChatCompletionSession, AiChatCompletionsInput, AiModelCapabilities, AiModelCost } from "../Types";
import type { AiModelBehavior, AiModelEntry } from "./Entry";

import { ModelEntry } from "./ModelEntry";

export type AiChatModel = CatalogChat & { completions: (input: AiChatCompletionsInput) => AiChatCompletionSession };

export type CatalogChat = AiModelEntry & { type: `chat` };

export const ModelChat = ({
  behavior,
  capabilities,
  cost,
  name,
}: {
  behavior?: Partial<AiModelBehavior>;
  capabilities: AiModelCapabilities;
  cost: AiModelCost;
  name: string;
}): CatalogChat => ModelEntry.catalog(`chat`, { behavior, capabilities, cost, name });
