/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { TaskEvent, TaskService } from "@snappy/tasks";

import { z } from "zod";

import { RpcScope } from "./RpcContract";
import { TaskMedia } from "./TaskMedia";

export const TaskRpc = (tasks: TaskService) => {
  const autonomy = z.enum([`auto`, `collaborative`, `manual`]);

  const attachment = z.object({
    artifactId: z.string().min(1).max(100).optional(),
    dataUrl: z.string().max(6_000_000).optional(),
    id: z.string().max(100).optional(),
    mime: z.string().min(1).max(200),
    name: z.string().min(1).max(300),
    size: z.number().nonnegative().max(10_000_000),
    text: z.string().max(40_000).optional(),
  });

  const attachments = z.array(attachment).max(5).optional();
  const purpose = z.enum([`chat`, `image`, `vision`, `webSearch`, `speechRecognition`]);
  const modelId = z.string().min(1).max(160);

  const models = z
    .strictObject({
      chat: modelId.optional(),
      image: modelId.optional(),
      speechRecognition: modelId.optional(),
      vision: modelId.optional(),
      webSearch: modelId.optional(),
    })
    .optional();

  return {
    rpc: {
      answer: RpcScope.mut(
        z.object({ answer: z.record(z.string(), z.unknown()), id: z.string() }),
        async ({ dbUser, input }) => tasks.answerHuman(dbUser.id, input.id, input.answer),
      ),
      create: RpcScope.mut(
        z.strictObject({
          attachments,
          autonomy: autonomy.optional(),
          goal: z.string().min(1).max(12_000),
          locale: z.enum([`en`, `ru`]).optional(),
          model: modelId.optional(),
          models,
          pluginId: z.string().min(1).max(80).optional(),
          projectId: z.string().optional(),
          title: z.string().max(160).optional(),
        }),
        async ({ dbUser, input, locale }) =>
          tasks.createTask(dbUser.id, { ...input, locale: input.locale ?? locale }).then(TaskMedia.compact),
      ),
      events: RpcScope.mut(
        { live: tasks.subscribe },
        () =>
          ({
            createdAt: new Date(0).toISOString(),
            id: ``,
            payload: {},
            seq: 0,
            taskId: ``,
            type: ``,
          }) satisfies TaskEvent,
      ),
      get: RpcScope.query(z.object({ id: z.string() }), async ({ dbUser, input }) =>
        tasks.getTask(dbUser.id, input.id).then(TaskMedia.optional),
      ),
      list: RpcScope.query(
        z.object({
          before: z.object({ createdAt: z.iso.datetime(), id: z.string().max(100) }).optional(),
          changed: z.array(z.string().max(100)).max(40).optional(),
        }),
        async ({ dbUser, input }) => {
          const page = await tasks.listBoard(dbUser.id, input).catch((error: unknown) => {
            throw new Error(`Could not load works`, { cause: error });
          });

          return { ...page, tasks: page.tasks.map(TaskMedia.compact) };
        },
      ),
      message: RpcScope.mut(
        z.object({ attachments, content: z.string().max(12_000), id: z.string() }),
        async ({ dbUser, input }) =>
          tasks.sendMessage(dbUser.id, input.id, input.content, input.attachments).then(TaskMedia.optional),
      ),
      pause: RpcScope.mut(z.object({ id: z.string() }), async ({ dbUser, input }) =>
        tasks
          .pauseTask(dbUser.id, input.id)
          .then(async () => tasks.getTask(dbUser.id, input.id))
          .then(TaskMedia.optional),
      ),
      plugins: RpcScope.query(async ({ dbUser }) => tasks.listPlugins(dbUser.id)),
      projects: {
        create: RpcScope.mut(
          z.object({ localPath: z.string(), name: z.string().min(1).max(200) }),
          async ({ dbUser, input }) => tasks.createProject(dbUser.id, input),
        ),
        list: RpcScope.query(async ({ dbUser }) => tasks.listProjects(dbUser.id)),
      },
      resume: RpcScope.mut(z.object({ id: z.string() }), async ({ dbUser, input }) =>
        tasks.resumeTask(dbUser.id, input.id).then(TaskMedia.optional),
      ),
      setAutonomy: RpcScope.mut(z.object({ autonomy, id: z.string() }), async ({ dbUser, input }) =>
        tasks.setAutonomy(dbUser.id, input.id, input.autonomy).then(TaskMedia.optional),
      ),
      setModel: RpcScope.mut(
        z.strictObject({ id: z.string(), model: modelId, purpose: purpose.optional() }),
        async ({ dbUser, input }) =>
          tasks.setModel(dbUser.id, input.id, input.model, input.purpose).then(TaskMedia.optional),
      ),
      stop: RpcScope.mut(z.object({ id: z.string() }), async ({ dbUser, input }) =>
        tasks
          .stopTask(dbUser.id, input.id)
          .then(async () => tasks.getTask(dbUser.id, input.id))
          .then(TaskMedia.optional),
      ),
    },
  };
};

export type TaskModule = ReturnType<typeof TaskRpc>;
