// cspell:word aitunnel
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/immutable-data */
/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable promise/always-return */
import type { Db, DbUser } from "@snappy/db";
import type { ServerApp } from "@snappy/server-module";

import { Config } from "@snappy/config";
import { _, HttpStatus } from "@snappy/core";
import { z } from "zod";

import type { AppLog } from "../AppLog";
import type { Balance } from "../Balance";
import type { BetterAuth } from "../BetterAuth";

import { Session } from "../Session";
import { PayloadProxy } from "./PayloadProxy";

export type AiTunnelProxyConfig = {
  balance: Balance;
  betterAuth: BetterAuth;
  db: ReturnType<typeof Db>;
  upstream?: string;
};

export const AiTunnelProxy = async (app: ServerApp, { balance, betterAuth, db, upstream }: AiTunnelProxyConfig) => {
  type State = { billingDone?: boolean; dbUser: DbUser; log: AppLog };

  const upstreamHost = `api.aitunnel.ru`;

  await PayloadProxy(app, {
    gate: async headers => {
      const resolved = await Session.resolve(betterAuth, new Headers(headers as HeadersInit), db);
      if (resolved === undefined) {
        return { allow: false, body: { status: `unauthorized` }, status: HttpStatus.unauthorized };
      }
      const { dbUser, log } = resolved;
      if (await balance.isLlmBlocked(dbUser)) {
        log.ai.warn(`ai.gate.blocked`);

        return { allow: false, body: { status: `balanceBlocked` }, status: HttpStatus.ok };
      }

      return { allow: true, state: { billingDone: false, dbUser, log } satisfies State };
    },
    headers: outgoing => {
      const rest = Object.fromEntries(
        Object.entries(outgoing).filter(([key]) => ![`cookie`, `host`].includes(key.toLowerCase())),
      );

      return { ...rest, authorization: `Bearer ${Config.aiTunnelKey()}`, host: upstreamHost };
    },
    onPayload: (payload, path, state) => {
      if (state === undefined || !(`dbUser` in state)) {
        return;
      }
      const tunnel = state as State;
      if (tunnel.billingDone === true) {
        return;
      }
      const parsed = z
        .object({ model: z.string().optional(), usage: z.object({ cost_rub: z.number() }) })
        .safeParse(payload);
      if (!parsed.success) {
        return;
      }
      const { model, usage } = parsed.data;
      const debit = { call: path, cost: usage.cost_rub, model: model ?? `` };
      void balance.debitForLlm(tunnel.dbUser, usage.cost_rub, { call: debit.call, model: debit.model }).then(
        () => {
          tunnel.billingDone = true;
          tunnel.log.ai.info(`ai.debit.ok`, debit);
        },
        () => tunnel.log.ai.error(`ai.debit.failed`, debit),
      );
    },
    prefix: `/api/ai-tunnel`,
    upstream: upstream ?? _.https(upstreamHost),
  });
};
