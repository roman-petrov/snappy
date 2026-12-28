/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable unicorn/no-null */
import type { Db } from "@snappy/db";
import type { ServerApp } from "@snappy/server-module";

import { Config } from "@snappy/config";
import { HttpStatus, MimeType } from "@snappy/core";
import { Readable } from "node:stream";

import type { BetterAuth } from "./BetterAuth";

import { ImageRoute } from "./ImageRoute";
import { Session } from "./Session";

export type ImagesConfig = { app: ServerApp; betterAuth: BetterAuth; db: Db };

const mount = ({ app, betterAuth, db }: ImagesConfig) => {
  app.get(ImageRoute.mount, async (request, context) => {
    const resolved = await Session.resolve(betterAuth, request.headers, db);

    if (resolved === undefined) {
      return new Response(null, { status: HttpStatus.unauthorized });
    }

    const file = context.params[`file`];
    if (file === undefined) {
      return new Response(null, { status: HttpStatus.notFound });
    }
    const stream = await resolved.dbUser.feed.image(file);

    if (stream === undefined) {
      return new Response(null, { status: HttpStatus.notFound });
    }

    const headers = new Headers({
      "cache-control": `private, max-age=${Config.s3ObjectMaxAgeSec}, immutable`,
      "content-type": MimeType.imagePng,
    });

    return new Response(Readable.toWeb(stream) as unknown as BodyInit, { headers });
  });
};

export const Images = { mount };

export type Images = typeof Images;
