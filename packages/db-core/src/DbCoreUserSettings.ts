/* eslint-disable functional/no-expression-statements */
import { AiConstants, type AiImageQuality, AiModels } from "@snappy/ai";
import { eq } from "drizzle-orm";

import { DbCoreConvert } from "./DbCoreConvert";
import { DbCoreLive } from "./DbCoreLive";
import { userSettings } from "./DbCoreSchema";

export type DbCoreSettings = {
  aiTunnelDirect: boolean;
  aiTunnelKey: string;
  llmChatModel: string;
  llmImageModel: string;
  llmImageQuality: AiImageQuality;
  llmSpeechRecognitionModel: string;
  llmVisionModel: string;
  llmWebSearchModel: string;
};

export const DbCoreUserSettings = DbCoreLive<DbCoreSettings>()(({ db, emit, userId }) => {
  const imageQuality = (value: string | undefined) =>
    AiConstants.imageQuality.find(quality => quality === value) ?? AiConstants.defaults.imageQuality;

  const or = (value: null | string | undefined, fallback: string) => DbCoreConvert.optional(value) ?? fallback;

  const fromRow = (row: typeof userSettings.$inferSelect | undefined): DbCoreSettings => ({
    aiTunnelDirect: row?.aiTunnelDirect ?? false,
    aiTunnelKey: row?.aiTunnelKey ?? ``,
    llmChatModel: or(row?.llmChatModel, AiModels.fallback.chat.name),
    llmImageModel: or(row?.llmImageModel, AiModels.fallback.image.name),
    llmImageQuality: imageQuality(DbCoreConvert.optional(row?.llmImageQuality)),
    llmSpeechRecognitionModel: or(row?.llmSpeechRecognitionModel, AiModels.fallback.speechRecognition.name),
    llmVisionModel: or(row?.llmVisionModel, AiModels.fallback.vision.name),
    llmWebSearchModel: or(row?.llmWebSearchModel, AiModels.fallback.webSearch.name),
  });

  const read = async () =>
    fromRow((await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1))[0]);

  const update = async (snapshot: DbCoreSettings) => {
    await db
      .insert(userSettings)
      .values({ userId, ...snapshot })
      .onConflictDoUpdate({ set: snapshot, target: userSettings.userId });
    emit(snapshot);

    return snapshot;
  };

  return { read, update };
});

export type DbCoreUserSettings = ReturnType<typeof DbCoreUserSettings>;
