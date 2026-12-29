/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable functional/no-expression-statements */
import type { ServerApp } from "@snappy/server-module";

import { _ } from "@snappy/core";
import { z } from "zod";

import { RpcScope } from "./RpcContract";
import { Session } from "./Session";

export const Auth = () => {
  const signInBody = z.object({ password: z.string(), username: z.string() });
  const session = RpcScope.open(async ({ ctx }) => ({ ok: ctx.admin === true }));

  const registerHttp = (app: ServerApp) => {
    app.post(`/api/admin/session`, async request => {
      const parsed = signInBody.safeParse(await _.attemptAsync(async () => (await request.json()) as unknown));
      if (!parsed.success || !Session.credentialsMatch(parsed.data.username, parsed.data.password)) {
        return Response.json({ status: `invalidCredentials` as const });
      }

      return Response.json({ status: `ok` as const }, { headers: { "set-cookie": Session.apply(Session.issue()) } });
    });

    app.route(`DELETE`, `/api/admin/session`, () =>
      Response.json({ ok: true as const }, { headers: { "set-cookie": Session.clear() } }),
    );
  };

  const rpc = { session };

  return { registerHttp, rpc };
};

export type Auth = ReturnType<typeof Auth>;
