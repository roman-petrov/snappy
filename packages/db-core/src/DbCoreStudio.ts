/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/no-expression-statements */
import type { Prisma, PrismaClient } from "./generated/client";

export type DbCoreStudioChat = DbCoreStudioChatSummary & { data: unknown };

export type DbCoreStudioChatInput = {
  data: Prisma.InputJsonValue;
  id: string;
  preview?: string;
  scenario?: string;
  title?: string;
};

export type DbCoreStudioChatSummary = {
  createdAt: string;
  id: string;
  preview: string;
  scenario: string;
  title: string;
  updatedAt: string;
};

export type DbCoreStudioContext = {
  content: string;
  createdAt: string;
  enabled: boolean;
  id: string;
  kind: string;
  src: string;
  title: string;
  updatedAt: string;
};

export type DbCoreStudioContextInput = Omit<DbCoreStudioContext, `createdAt` | `updatedAt`>;

export type DbCoreStudioPreference = {
  category: string;
  createdAt: string;
  id: string;
  key: string;
  label: string;
  updatedAt: string;
  value: string;
};

export type DbCoreStudioPreferenceInput = Omit<DbCoreStudioPreference, `createdAt` | `updatedAt`>;

export type DbCoreStudioProfile = { learning: boolean; style: string };

const iso = (value: Date) => value.toISOString();

export const DbCoreStudio = (prisma: PrismaClient) => {
  const inputJson = (value: unknown) => value as Prisma.InputJsonValue;

  const chatSummary = (row: {
    createdAt: Date;
    id: string;
    preview: string;
    scenario: string;
    title: string;
    updatedAt: Date;
  }): DbCoreStudioChatSummary => ({
    createdAt: iso(row.createdAt),
    id: row.id,
    preview: row.preview,
    scenario: row.scenario,
    title: row.title,
    updatedAt: iso(row.updatedAt),
  });

  const listChats = async (userId: string) => {
    const rows = await prisma.studioChat.findMany({
      orderBy: [{ updatedAt: `desc` }, { id: `desc` }],
      select: { createdAt: true, id: true, preview: true, scenario: true, title: true, updatedAt: true },
      take: 60,
      where: { userId },
    });

    return rows.map(chatSummary);
  };

  const getChat = async (userId: string, id: string): Promise<DbCoreStudioChat | undefined> => {
    const row = await prisma.studioChat.findFirst({ where: { id, userId } });
    if (row === null) {
      return undefined;
    }

    return { ...chatSummary(row), data: row.data };
  };

  const saveChat = async (userId: string, input: DbCoreStudioChatInput): Promise<DbCoreStudioChat> => {
    const existing = await prisma.studioChat.findFirst({ select: { id: true }, where: { id: input.id, userId } });

    const fields = {
      data: inputJson(input.data),
      preview: input.preview ?? ``,
      scenario: input.scenario ?? `ask`,
      title: input.title ?? ``,
    };

    const row =
      existing === null
        ? await prisma.studioChat.create({ data: { id: input.id, userId, ...fields } })
        : await prisma.studioChat.update({ data: fields, where: { id: existing.id } });

    return { ...chatSummary(row), data: row.data };
  };

  const removeChat = async (userId: string, id: string) => {
    await prisma.studioChat.deleteMany({ where: { id, userId } });

    return { id };
  };

  const preference = (row: {
    category: string;
    createdAt: Date;
    id: string;
    key: string;
    label: string;
    updatedAt: Date;
    value: string;
  }): DbCoreStudioPreference => ({
    category: row.category,
    createdAt: iso(row.createdAt),
    id: row.id,
    key: row.key,
    label: row.label,
    updatedAt: iso(row.updatedAt),
    value: row.value,
  });

  const listPreferences = async (userId: string) =>
    (
      await prisma.studioPreference.findMany({
        orderBy: [{ category: `asc` }, { updatedAt: `desc` }],
        where: { userId },
      })
    ).map(preference);

  const savePreference = async (userId: string, input: DbCoreStudioPreferenceInput) => {
    const existing = await prisma.studioPreference.findFirst({ select: { id: true }, where: { id: input.id, userId } });
    const fields = { category: input.category, key: input.key, label: input.label, value: input.value };

    const row =
      existing === null
        ? await prisma.studioPreference.create({ data: { id: input.id, userId, ...fields } })
        : await prisma.studioPreference.update({ data: fields, where: { id: existing.id } });

    return preference(row);
  };

  const removePreference = async (userId: string, id: string) => {
    await prisma.studioPreference.deleteMany({ where: { id, userId } });

    return { id };
  };

  const clearPreferences = async (userId: string) => {
    await prisma.studioPreference.deleteMany({ where: { userId } });

    return { cleared: true };
  };

  const context = (row: {
    content: string;
    createdAt: Date;
    enabled: boolean;
    id: string;
    kind: string;
    src: string;
    title: string;
    updatedAt: Date;
  }): DbCoreStudioContext => ({
    content: row.content,
    createdAt: iso(row.createdAt),
    enabled: row.enabled,
    id: row.id,
    kind: row.kind,
    src: row.src,
    title: row.title,
    updatedAt: iso(row.updatedAt),
  });

  const listContexts = async (userId: string) =>
    (await prisma.studioContext.findMany({ orderBy: [{ createdAt: `desc` }], where: { userId } })).map(context);

  const saveContext = async (userId: string, input: DbCoreStudioContextInput) => {
    const existing = await prisma.studioContext.findFirst({ select: { id: true }, where: { id: input.id, userId } });

    const fields = {
      content: input.content,
      enabled: input.enabled,
      kind: input.kind,
      src: input.src,
      title: input.title,
    };

    const row =
      existing === null
        ? await prisma.studioContext.create({ data: { id: input.id, userId, ...fields } })
        : await prisma.studioContext.update({ data: fields, where: { id: existing.id } });

    return context(row);
  };

  const removeContext = async (userId: string, id: string) => {
    await prisma.studioContext.deleteMany({ where: { id, userId } });

    return { id };
  };

  const getProfile = async (userId: string): Promise<DbCoreStudioProfile> => {
    const row = await prisma.studioProfile.findUnique({ where: { userId } });

    return { learning: row?.learning ?? true, style: row?.style ?? `balanced` };
  };

  const saveProfile = async (userId: string, input: DbCoreStudioProfile) => {
    const row = await prisma.studioProfile.upsert({ create: { userId, ...input }, update: input, where: { userId } });

    return { learning: row.learning, style: row.style };
  };

  return {
    chats: { get: getChat, list: listChats, remove: removeChat, save: saveChat },
    contexts: { list: listContexts, remove: removeContext, save: saveContext },
    preferences: { clear: clearPreferences, list: listPreferences, remove: removePreference, save: savePreference },
    profile: { get: getProfile, save: saveProfile },
  };
};

export type DbCoreStudio = ReturnType<typeof DbCoreStudio>;
