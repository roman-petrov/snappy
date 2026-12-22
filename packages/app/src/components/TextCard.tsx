import type { AiChatModel } from "@snappy/ai";

import type { FeedItemBindings } from "./hooks";

import { useTextCardState } from "./TextCard.state";
import { TextCardView } from "./TextCard.view";

export type TextCardProps = Omit<FeedItemBindings, `model`> & { model: AiChatModel };

export const TextCard = (props: TextCardProps) => <TextCardView {...useTextCardState(props)} />;
