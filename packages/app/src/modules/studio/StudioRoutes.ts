import { Snappy } from "../snappy/pages";
import { StudioArchive, StudioChat, StudioContextPage, StudioMemoryPage } from "./pages";

export const StudioRoutes = {
  archive: { page: StudioArchive, path: `studio/archive` },
  chat: { page: StudioChat, path: `studio/chat/:chatId` },
  context: { page: StudioContextPage, path: `studio/context` },
  legacy: { page: Snappy, path: `studio/archive/legacy` },
  memory: { page: StudioMemoryPage, path: `studio/memory` },
} as const;
