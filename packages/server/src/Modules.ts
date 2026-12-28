/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable no-await-in-loop */
/* eslint-disable unicorn/no-null */
import type { RoutesInput, ServerApp, ServerModule, ServerModuleConfig, StreamRoute } from "@snappy/server-module";

import { HttpStatus, type MimeType } from "@snappy/core";
import { Settings } from "@snappy/ui-core";

import { Static } from "./Static";

const textResponse = (type: MimeType, body: string) => new Response(body, { headers: { "content-type": type } });

const streamResponse = async (route: StreamRoute): Promise<Response> => {
  const file = Bun.file(route.file);
  if (!(await file.exists())) {
    return new Response(null, { status: HttpStatus.notFound });
  }
  const headers = new Headers({ "content-type": route.type });
  if (route.disposition !== undefined) {
    headers.set(`content-disposition`, route.disposition);
  }

  return new Response(file, { headers });
};

const register = (app: ServerApp, { files = [], localeTexts = [], streams = [], texts = [] }: RoutesInput) => {
  for (const { path, text, type } of texts) {
    app.get(path, () => textResponse(type, text));
  }
  for (const { path, text, type } of localeTexts) {
    app.get(path, request => textResponse(type, text(Settings(request).locale)));
  }
  for (const { name, path, root } of files) {
    app.get(path, async request => Static.serveFile(request, root, name));
  }
  for (const stream of streams) {
    app.get(stream.path, async () => streamResponse(stream));
  }
};

const run = async (factories: readonly ServerModule[], config: ServerModuleConfig) => {
  for (const factory of factories) {
    const module = factory(config.distDir);
    await module.run(config);
    const input = await module.routes?.(config);
    if (input !== undefined) {
      register(config.app, input);
    }
  }
};

export const Modules = { register, run };
