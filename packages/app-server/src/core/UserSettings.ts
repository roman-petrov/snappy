/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { Db, DbSettings, DbUser } from "@snappy/db";
import type { TaskServerPlugin } from "@snappy/tasks";

import { AiConstants, AiModelChoice, type EnabledModels, type ModelPurpose } from "@snappy/ai";
import { z } from "zod";

import { RpcScope } from "./RpcContract";

export const UserSettings = (db: Db, plugins: readonly TaskServerPlugin[] = []) => {
  const modelId = z.string().min(1).max(160);
  const enabledList = z.array(modelId).max(200);

  const enabledModelsSchema = z.strictObject({
    chat: enabledList,
    image: enabledList,
    speechRecognition: enabledList,
    vision: enabledList,
    webSearch: enabledList,
  });

  const settingsSchema = z.object({
    aiTunnelDirect: z.boolean(),
    aiTunnelKey: z.string(),
    enabledModels: enabledModelsSchema,
    enabledPlugins: z.array(z.string().min(1).max(80)).max(100),
    llmChatModel: z.string(),
    llmImageModel: z.string(),
    llmImageQuality: z.enum(AiConstants.imageQuality),
    llmReasoningEffort: z.enum(AiConstants.reasoningEffort),
    llmSpeechRecognitionModel: z.string(),
    llmVisionModel: z.string(),
    llmWebSearchModel: z.string(),
  }) satisfies z.ZodType<DbSettings>;

  const optionalPluginIds = new Set(
    plugins.filter(plugin => plugin.manifest.required !== true).map(plugin => plugin.manifest.id),
  );

  const normalizePlugins = (ids: readonly string[]) => [...new Set(ids)].filter(id => optionalPluginIds.has(id));

  const patchSchema = settingsSchema
    .partial()
    .extend({ enabledModels: enabledModelsSchema.partial().strict().optional() });

  const { doc } = RpcScope;
  const read = async (user: DbUser) => user.settings.read();

  const allowedId = (purpose: ModelPurpose, enabled: EnabledModels, id: string) =>
    AiModelChoice.allowed(purpose, enabled).some(item => item.name === id);

  const knownId = (purpose: ModelPurpose, id: string) =>
    AiModelChoice.candidates(purpose).some(item => item.name === id);

  const mergeEnabled = (
    current: EnabledModels,
    patch: Partial<Record<ModelPurpose, string[]>> | undefined,
  ): EnabledModels => {
    if (patch === undefined) {
      return current;
    }

    const nextList = (purpose: ModelPurpose) => {
      const list = patch[purpose];
      if (list === undefined) {
        return current[purpose];
      }
      if (list.some(id => !knownId(purpose, id))) {
        throw new Error(`unknown model`);
      }
      if (AiModelChoice.required(purpose) && list.length === 0) {
        throw new Error(`last chat model`);
      }

      return list;
    };

    const enabled = AiModelChoice.normalizeEnabled({
      chat: nextList(`chat`),
      image: nextList(`image`),
      speechRecognition: nextList(`speechRecognition`),
      vision: nextList(`vision`),
      webSearch: nextList(`webSearch`),
    });
    if (enabled.chat.length === 0) {
      throw new Error(`last chat model`);
    }

    return enabled;
  };

  const nextPreference = ({
    current,
    enabled,
    explicit,
    purpose,
  }: {
    current: string;
    enabled: EnabledModels;
    explicit: string | undefined;
    purpose: ModelPurpose;
  }) => {
    if (explicit !== undefined) {
      const next = explicit.trim();
      if (next === ``) {
        if (AiModelChoice.required(purpose)) {
          throw new Error(`model is required`);
        }

        return ``;
      }
      if (!knownId(purpose, next)) {
        throw new Error(`unknown model`);
      }
      if (!allowedId(purpose, enabled, next)) {
        throw new Error(`model is not enabled`);
      }

      return next;
    }

    return AiModelChoice.resolve({ enabled, preference: current === `` ? undefined : current, purpose }) ?? ``;
  };

  const rpc = {
    get: doc(db.settings, async ({ dbUser }) => read(dbUser)),
    set: doc(db.settings, patchSchema, async ({ dbUser, input }) => {
      if (
        input.aiTunnelDirect === undefined &&
        input.aiTunnelKey === undefined &&
        input.enabledModels === undefined &&
        input.enabledPlugins === undefined &&
        input.llmChatModel === undefined &&
        input.llmImageQuality === undefined &&
        input.llmReasoningEffort === undefined &&
        input.llmImageModel === undefined &&
        input.llmVisionModel === undefined &&
        input.llmWebSearchModel === undefined &&
        input.llmSpeechRecognitionModel === undefined
      ) {
        return read(dbUser);
      }

      const current = await read(dbUser);
      const enabled = mergeEnabled(current.enabledModels, input.enabledModels);
      const aiTunnelKey = input.aiTunnelKey === undefined ? current.aiTunnelKey : input.aiTunnelKey.trim();

      return dbUser.settings.update({
        aiTunnelDirect: input.aiTunnelDirect ?? current.aiTunnelDirect,
        aiTunnelKey,
        enabledModels: input.enabledModels === undefined ? undefined : enabled,
        enabledPlugins:
          input.enabledPlugins === undefined ? current.enabledPlugins : normalizePlugins(input.enabledPlugins),
        llmChatModel: nextPreference({
          current: current.llmChatModel,
          enabled,
          explicit: input.llmChatModel,
          purpose: `chat`,
        }),
        llmImageModel: nextPreference({
          current: current.llmImageModel,
          enabled,
          explicit: input.llmImageModel,
          purpose: `image`,
        }),
        llmImageQuality: input.llmImageQuality ?? current.llmImageQuality,
        llmReasoningEffort: input.llmReasoningEffort ?? current.llmReasoningEffort,
        llmSpeechRecognitionModel: nextPreference({
          current: current.llmSpeechRecognitionModel,
          enabled,
          explicit: input.llmSpeechRecognitionModel,
          purpose: `speechRecognition`,
        }),
        llmVisionModel: nextPreference({
          current: current.llmVisionModel,
          enabled,
          explicit: input.llmVisionModel,
          purpose: `vision`,
        }),
        llmWebSearchModel: nextPreference({
          current: current.llmWebSearchModel,
          enabled,
          explicit: input.llmWebSearchModel,
          purpose: `webSearch`,
        }),
      });
    }),
  };

  return { read, rpc };
};

export type UserSettings = ReturnType<typeof UserSettings>;
