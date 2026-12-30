// cspell:word nosniff
/* eslint-disable functional/no-expression-statements */
/* eslint-disable unicorn/no-null */
import type { Db, DbUser } from "@snappy/db";
import type { HttpHandler, HttpRequestContext, ServerApp } from "@snappy/server-module";

import { Config } from "@snappy/config";
import { HttpStatus, MimeType } from "@snappy/core";

import type { BetterAuth } from "./BetterAuth";

import { ImageRoute } from "./ImageRoute";
import { Session } from "./Session";
import { TaskMedia } from "./TaskMedia";

export type ImagesConfig = { app: ServerApp; betterAuth: BetterAuth; db: Db };

const mount = ({ app, betterAuth, db }: ImagesConfig) => {
  const withUser =
    (handle: (user: DbUser, parameters: HttpRequestContext[`params`]) => Promise<Response>): HttpHandler =>
    async (request, { params: parameters }) => {
      const resolved = await Session.resolve(betterAuth, request.headers, db);

      return resolved === undefined
        ? new Response(null, { status: HttpStatus.unauthorized })
        : handle(resolved.dbUser, parameters);
    };

  app.get(
    TaskMedia.mount,
    withUser(async ({ id }, { file, task: taskId }) => {
      if (taskId === undefined || taskId === `` || file === undefined || file === ``) {
        return new Response(null, { status: HttpStatus.notFound });
      }
      const files = await db.tasks(id).artifacts(taskId);
      const artifact = files.find(item => item.id === file.split(`.`)[0]);
      const type = artifact === undefined ? undefined : TaskMedia.format(artifact.url);
      if (artifact === undefined || type === undefined || file !== `${artifact.id}.${type}`) {
        return new Response(null, { status: HttpStatus.notFound });
      }

      return new Response(Buffer.from(artifact.url.slice(artifact.url.indexOf(`,`) + 1), `base64`), {
        headers: {
          "cache-control": `private, max-age=3600`,
          "content-type": `image/${type}`,
          "x-content-type-options": `nosniff`,
        },
      });
    }),
  );

  app.get(
    ImageRoute.mount,
    withUser(async ({ feed }, { file }) => {
      if (file === undefined) {
        return new Response(null, { status: HttpStatus.notFound });
      }
      const stream = await feed.image(file);

      if (stream === undefined) {
        return new Response(null, { status: HttpStatus.notFound });
      }

      const headers = new Headers({
        "cache-control": `private, max-age=${Config.s3ObjectMaxAgeSec}, immutable`,
        "content-type": MimeType.imagePng,
      });

      return new Response(stream, { headers });
    }),
  );
};

export const Images = { mount };

export type Images = typeof Images;
