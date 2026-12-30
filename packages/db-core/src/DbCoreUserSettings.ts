/* eslint-disable functional/no-expression-statements */
import {
  AiConstants,
  type AiImageQuality,
  AiModelChoice,
  type AiReasoningChoice,
  type EnabledModels,
  type ModelPurpose,
} from "@snappy/ai";
import { eq, sql } from "drizzle-orm";

import { DbCoreConvert } from "./DbCoreConvert";
import { DbCoreLive } from "./DbCoreLive";
import { userSettings } from "./DbCoreSchema";

export type DbCoreSettings = {
  aiTunnelDirect: boolean;
  aiTunnelKey: string;
  enabledModels: EnabledModels;
  enabledPlugins: string[];
  llmChatModel: string;
  llmImageModel: string;
  llmImageQuality: AiImageQuality;
  llmReasoningEffort: AiReasoningChoice;
  llmSpeechRecognitionModel: string;
  llmVisionModel: string;
  llmWebSearchModel: string;
};

type DbCoreSettingsWrite = Omit<DbCoreSettings, `enabledModels`> & { enabledModels?: EnabledModels };

export const DbCoreUserSettings = DbCoreLive<DbCoreSettings>()(({ db, emit, userId }) => {
  const imageQuality = (value: string | undefined) =>
    AiConstants.imageQuality.find(quality => quality === value) ?? AiConstants.defaults.imageQuality;

  const reasoningEffort = (value: string | undefined) =>
    AiConstants.reasoningEffort.find(effort => effort === value) ?? AiConstants.defaults.reasoningEffort;

  const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === `object` && value !== null && !Array.isArray(value);

  const storedEnabled = (value: unknown): Partial<Record<ModelPurpose, readonly string[]>> | undefined => {
    if (!isRecord(value)) {
      return undefined;
    }

    return Object.fromEntries(
      AiModelChoice.purposes.flatMap(purpose => {
        const list = value[purpose];
        if (list === undefined) {
          return [];
        }

        return [[purpose, Array.isArray(list) ? list.filter((item): item is string => typeof item === `string`) : []]];
      }),
    );
  };

  const storedPreference = (
    purpose: ModelPurpose,
    value: null | string | undefined,
    legacy: boolean,
  ): string | undefined => {
    const preference = DbCoreConvert.optional(value);
    if (preference === undefined || preference === ``) {
      return undefined;
    }
    if (!legacy) {
      return preference;
    }

    return AiModelChoice.candidates(purpose).some(entry => entry.name === preference) ? preference : undefined;
  };

  const retainLegacy = (enabled: EnabledModels, row: typeof userSettings.$inferSelect | undefined): EnabledModels => {
    if (row === undefined) {
      return enabled;
    }

    const add = (purpose: ModelPurpose, list: string[], value: null | string | undefined) => {
      const preference = storedPreference(purpose, value, true);
      if (preference === undefined || list.includes(preference)) {
        return list;
      }

      return [...list, preference];
    };

    return {
      chat: add(`chat`, enabled.chat, row.llmChatModel),
      image: add(`image`, enabled.image, row.llmImageModel),
      speechRecognition: add(`speechRecognition`, enabled.speechRecognition, row.llmSpeechRecognitionModel),
      vision: add(`vision`, enabled.vision, row.llmVisionModel),
      webSearch: add(`webSearch`, enabled.webSearch, row.llmWebSearchModel),
    };
  };

  const resolvedPreference = (
    purpose: ModelPurpose,
    enabled: EnabledModels,
    value: null | string | undefined,
    legacy: boolean,
  ) => AiModelChoice.resolve({ enabled, preference: storedPreference(purpose, value, legacy), purpose }) ?? ``;

  const fromRow = (row: typeof userSettings.$inferSelect | undefined): DbCoreSettings => {
    const stored = storedEnabled(row?.enabledModels);
    const legacy = stored === undefined;
    const storedReasoning = row?.llmReasoningEffort;
    const normalized = AiModelChoice.normalizeEnabled(stored);
    const enabled = legacy ? retainLegacy(normalized, row) : normalized;

    return {
      aiTunnelDirect: row?.aiTunnelDirect ?? false,
      aiTunnelKey: row?.aiTunnelKey ?? ``,
      enabledModels: enabled,
      enabledPlugins: Array.isArray(row?.enabledPlugins)
        ? row.enabledPlugins.filter((item): item is string => typeof item === `string`)
        : [],
      llmChatModel: resolvedPreference(`chat`, enabled, row?.llmChatModel, legacy),
      llmImageModel: resolvedPreference(`image`, enabled, row?.llmImageModel, legacy),
      llmImageQuality: imageQuality(DbCoreConvert.optional(row?.llmImageQuality)),
      llmReasoningEffort: reasoningEffort(DbCoreConvert.optional(storedReasoning)),
      llmSpeechRecognitionModel: resolvedPreference(
        `speechRecognition`,
        enabled,
        row?.llmSpeechRecognitionModel,
        legacy,
      ),
      llmVisionModel: resolvedPreference(`vision`, enabled, row?.llmVisionModel, legacy),
      llmWebSearchModel: resolvedPreference(`webSearch`, enabled, row?.llmWebSearchModel, legacy),
    };
  };

  const read = async () => {
    const [row] = await db.select().from(userSettings).where(eq(userSettings.userId, userId)).limit(1);

    return fromRow(row);
  };

  const preferenceValue = (value: string) => (value === `` ? sql`NULL` : value);

  const update = async (snapshot: DbCoreSettingsWrite) => {
    const values = {
      aiTunnelDirect: snapshot.aiTunnelDirect,
      aiTunnelKey: snapshot.aiTunnelKey,
      enabledModels: snapshot.enabledModels,
      enabledPlugins: snapshot.enabledPlugins,
      llmChatModel: preferenceValue(snapshot.llmChatModel),
      llmImageModel: preferenceValue(snapshot.llmImageModel),
      llmImageQuality: snapshot.llmImageQuality,
      llmReasoningEffort: snapshot.llmReasoningEffort,
      llmSpeechRecognitionModel: preferenceValue(snapshot.llmSpeechRecognitionModel),
      llmVisionModel: preferenceValue(snapshot.llmVisionModel),
      llmWebSearchModel: preferenceValue(snapshot.llmWebSearchModel),
    };
    await db
      .insert(userSettings)
      .values({ userId, ...values })
      .onConflictDoUpdate({ set: values, target: userSettings.userId });
    const next = await read();
    emit(next);

    return next;
  };

  return { read, update };
});

export type DbCoreUserSettings = ReturnType<typeof DbCoreUserSettings>;
