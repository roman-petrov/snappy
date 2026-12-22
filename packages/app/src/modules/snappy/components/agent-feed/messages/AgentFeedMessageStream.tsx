import { FeedStreamCard } from "../../../../../components";

export type AgentFeedMessageStreamProps = { onComplete?: (text: string) => void; stream: AsyncIterable<string> };

export const AgentFeedMessageStream = (props: AgentFeedMessageStreamProps) => (
  <FeedStreamCard {...props} theme="chat" />
);
