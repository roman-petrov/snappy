/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-promise-reject */
/* eslint-disable functional/no-try-statements */
import type { S3CoreUser } from "@snappy/s3-core";

import { Png } from "@snappy/core";
import { and, desc, eq, lt, or } from "drizzle-orm";

import type { DbCoreDb } from "./DbCoreClient";

import { DbCoreConvert } from "./DbCoreConvert";
import { DbCoreLive } from "./DbCoreLive";
import { feedArtifact } from "./DbCoreSchema";

export type DbCoreFeedArtifact = DbCoreFeedPatch & { generationPrompt: string; id: string };

export type DbCoreFeedCreate = DbCoreFeedPatch & { generationPrompt: string };

export type DbCoreFeedEvent = DbCoreFeedArtifact | { id: string };

export type DbCoreFeedPatch = { src: string; type: `image` } | { text: string; type: `text` };

type FeedRow = typeof feedArtifact.$inferSelect;

export const DbCoreFeed = DbCoreLive<DbCoreFeedEvent>().from(
  (_db: DbCoreDb, storage: S3CoreUser) => storage.id,
  (emit, db, storage) => {
    const userId = storage.id;
    const s3 = (file: string) => `feed/${file}`;

    const fromRow = ({ generationPrompt, id, src, text, type }: FeedRow): DbCoreFeedArtifact =>
      type === `image` ? { generationPrompt, id, src, type: `image` } : { generationPrompt, id, text, type: `text` };

    const publish = (row: FeedRow) => {
      const item = fromRow(row);
      emit(item);

      return item;
    };

    const storePng = async (src: string) => {
      const file = `${crypto.randomUUID()}${Png.suffix}`;
      await storage.putPng(s3(file), src);

      return file;
    };

    const byId = (id: string) => and(eq(feedArtifact.id, id), eq(feedArtifact.userId, userId));
    const item = async (id: string) => (await db.select().from(feedArtifact).where(byId(id)).limit(1))[0];

    const list = async ({ cursor, limit }: { cursor?: string; limit: number }) => {
      const [at, id] = cursor?.split(`|`) ?? [];
      const createdAt = at === undefined ? undefined : new Date(at);

      const rows = await db
        .select()
        .from(feedArtifact)
        .where(
          and(
            eq(feedArtifact.userId, userId),
            createdAt === undefined
              ? undefined
              : or(
                  lt(feedArtifact.createdAt, createdAt),
                  and(eq(feedArtifact.createdAt, createdAt), lt(feedArtifact.id, id ?? ``)),
                ),
          ),
        )
        .orderBy(desc(feedArtifact.createdAt), desc(feedArtifact.id))
        .limit(limit);

      const last = rows.at(-1);

      return {
        items: rows.map(fromRow),
        nextCursor:
          rows.length === limit && last !== undefined ? `${last.createdAt.toISOString()}|${last.id}` : undefined,
      };
    };

    const create = async (input: DbCoreFeedCreate) => {
      if (input.type === `image`) {
        const id = crypto.randomUUID();
        const file = await storePng(input.src);

        try {
          return publish(
            DbCoreConvert.first(
              await db
                .insert(feedArtifact)
                .values({ ...input, id, src: file, userId })
                .returning(),
            ),
          );
        } catch (error) {
          await storage.remove(s3(file));
          throw error;
        }
      }

      return publish(
        DbCoreConvert.first(
          await db
            .insert(feedArtifact)
            .values({ ...input, userId })
            .returning(),
        ),
      );
    };

    const patch = async (id: string, delta: DbCoreFeedPatch) => {
      if (delta.type === `image`) {
        const row = await item(id);
        if (row === undefined) {
          throw new Error(`Feed artifact missing`);
        }

        const file = await storePng(delta.src);
        if (row.src !== ``) {
          await storage.remove(s3(row.src));
        }

        return publish(
          DbCoreConvert.first(await db.update(feedArtifact).set({ src: file }).where(byId(id)).returning()),
        );
      }

      return publish(
        DbCoreConvert.first(await db.update(feedArtifact).set({ text: delta.text }).where(byId(id)).returning()),
      );
    };

    const remove = async (id: string) => {
      const row = await item(id);
      if (row === undefined) {
        return;
      }

      await db.delete(feedArtifact).where(byId(id));
      if (row.type === `image` && row.src !== ``) {
        await storage.remove(s3(row.src));
      }
      emit({ id });
    };

    const image = async (file: string) => {
      const [row] = await db
        .select({ id: feedArtifact.id })
        .from(feedArtifact)
        .where(and(eq(feedArtifact.src, file), eq(feedArtifact.type, `image`), eq(feedArtifact.userId, userId)))
        .limit(1);

      return row === undefined ? undefined : storage.stream(s3(file));
    };

    return { create, image, list, patch, remove };
  },
);

export type DbCoreFeed = ReturnType<typeof DbCoreFeed>;
