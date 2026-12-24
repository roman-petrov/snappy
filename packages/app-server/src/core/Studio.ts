/* eslint-disable @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unsafe-type-assertion, no-unused-vars */
import type { Db, DbStudioChatInput } from "@snappy/db";

import { z } from "zod";

import { RpcScope } from "./RpcContract";

const id = z.string().min(1).max(120);
const chatData = z.record(z.string(), z.unknown());

const chatInput = z.object({
  data: chatData,
  id,
  preview: z.string().max(240).optional(),
  scenario: z.string().max(40).optional(),
  title: z.string().max(120).optional(),
});

const preferenceInput = z.object({
  category: z.string().min(1).max(40),
  id,
  key: z.string().min(1).max(80),
  label: z.string().min(1).max(140),
  value: z.string().min(1).max(240),
});

const contextInput = z.object({
  content: z.string().max(20_000),
  enabled: z.boolean(),
  id,
  kind: z.enum([`text`, `image`, `brand`, `taste`]),
  src: z.string().max(500),
  title: z.string().min(1).max(120),
});

const profileInput = z.object({ learning: z.boolean(), style: z.enum([`simple`, `balanced`, `expert`]) });

export const Studio = (_db: Db) => {
  const { mut, query } = RpcScope;

  const rpc = {
    chatGet: query(z.object({ id }), async ({ dbUser, input }) => dbUser.studio.chats.get(dbUser.id, input.id)),
    chatList: query(z.object({}), async ({ dbUser }) => dbUser.studio.chats.list(dbUser.id)),
    chatRemove: mut(z.object({ id }), async ({ dbUser, input }) => dbUser.studio.chats.remove(dbUser.id, input.id)),
    chatSave: mut(chatInput, async ({ dbUser, input }) =>
      dbUser.studio.chats.save(dbUser.id, { ...input, data: input.data as DbStudioChatInput[`data`] }),
    ),
    contextList: query(z.object({}), async ({ dbUser }) => dbUser.studio.contexts.list(dbUser.id)),
    contextRemove: mut(z.object({ id }), async ({ dbUser, input }) =>
      dbUser.studio.contexts.remove(dbUser.id, input.id),
    ),
    contextSave: mut(contextInput, async ({ dbUser, input }) => dbUser.studio.contexts.save(dbUser.id, input)),
    preferenceClear: mut(z.object({}), async ({ dbUser }) => dbUser.studio.preferences.clear(dbUser.id)),
    preferenceList: query(z.object({}), async ({ dbUser }) => dbUser.studio.preferences.list(dbUser.id)),
    preferenceRemove: mut(z.object({ id }), async ({ dbUser, input }) =>
      dbUser.studio.preferences.remove(dbUser.id, input.id),
    ),
    preferenceSave: mut(preferenceInput, async ({ dbUser, input }) => dbUser.studio.preferences.save(dbUser.id, input)),
    profileGet: query(z.object({}), async ({ dbUser }) => dbUser.studio.profile.get(dbUser.id)),
    profileSave: mut(profileInput, async ({ dbUser, input }) => dbUser.studio.profile.save(dbUser.id, input)),
  };

  return { rpc };
};

export type Studio = ReturnType<typeof Studio>;
