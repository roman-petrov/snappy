/* eslint-disable no-duplicate-imports */
import type { StudioChatProps } from "./StudioChat.state";

import { useStudioChatState } from "./StudioChat.state";
import { StudioChatView } from "./StudioChat.view";

export const StudioChat = ({ chatId }: StudioChatProps) => <StudioChatView {...useStudioChatState({ chatId })} />;

export { type StudioChatProps } from "./StudioChat.state";
