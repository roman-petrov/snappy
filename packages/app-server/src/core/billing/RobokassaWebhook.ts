/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/no-null */
import type { ServerApp } from "@snappy/server-module";

import { Config, ConfigValues } from "@snappy/config";
import { _, HttpStatus, Json } from "@snappy/core";
import { type PaymentProvider, RobokassaConfig } from "@snappy/payment";
import { TunnelClient, TunnelHub } from "@snappy/tunnel";

import type { BalancePayment } from "../BalancePayment";

import { AppLog } from "../AppLog";

export type RobokassaWebhookConfig = { balancePayment: BalancePayment; payment: PaymentProvider };

export const RobokassaWebhook = async (app: ServerApp, { balancePayment, payment }: RobokassaWebhookConfig) => {
  const path = `/api/webhooks/robokassa`;
  const wsPath = `/api/tunnel`;
  const key = Config.tunnelKey();
  const log = AppLog();

  const parseBody = async (request: Request): Promise<unknown> => {
    const contentType = request.headers.get(`content-type`) ?? ``;
    const text = await request.text();
    if (text === ``) {
      return undefined;
    }
    if (contentType.includes(`application/x-www-form-urlencoded`)) {
      return _.fromEntries([...new URLSearchParams(text)]);
    }
    try {
      return Json.parse<unknown>(text);
    } catch {
      return text;
    }
  };

  const hint = (body: unknown) =>
    !(body instanceof Object) || _.isArray(body)
      ? {}
      : { invId: `InvId` in body ? body.InvId : undefined, outSum: `OutSum` in body ? body.OutSum : undefined };

  const handle = async (body: unknown): Promise<Response> => {
    const ack = await balancePayment.webhook(body);
    const ok = ack?.startsWith(`OK`) === true;
    log.payment.info(`robokassa.webhook.ack`, { ok, paymentId: ok ? ack.slice(2) : undefined });
    if (ack === undefined) {
      return new Response(null, { status: HttpStatus.ok });
    }

    return new Response(ack, { headers: { "content-type": `text/plain` }, status: HttpStatus.ok });
  };

  if (!ConfigValues.production()) {
    const url = `wss://${ConfigValues.prodHost}${wsPath}`;
    const fields = { url };
    app.post(path, async (request, context) => {
      const body = await parseBody(request);
      log.payment.info(`robokassa.webhook.dev-handle`, { ip: context.ip, ...hint(body) });

      return handle(body);
    });

    return TunnelClient({
      key,
      onClose: () => log.payment.warn(`tunnel.client.close`, fields),
      onDialError: ({ port, streamId }) => log.payment.error(`tunnel.client.dial-error`, { ...fields, port, streamId }),
      onOpen: () => log.payment.info(`tunnel.client.open`, fields),
      url,
    });
  }

  const { online, proxy } = TunnelHub({
    key,
    onAuthFailed: () => log.payment.warn(`tunnel.hub.auth-failed`),
    onOffline: () => log.payment.warn(`tunnel.hub.offline`),
    onReady: ({ port, replaced }) => log.payment.info(replaced ? `tunnel.hub.replaced` : `tunnel.hub.ready`, { port }),
  }).register(app, wsPath);

  app.post(path, async (request, context) => {
    const body = await parseBody(request);
    const { ip } = context;
    if (!RobokassaConfig.allowsIp(ip)) {
      log.payment.warn(`robokassa.webhook.ip-forbidden`, { ip });

      return new Response(null, { status: HttpStatus.forbidden });
    }
    const fields = { ip, path, ...hint(body) };
    if (payment.parseWebhook(body).ok) {
      log.payment.info(`robokassa.webhook.local`, fields);

      return handle(body);
    }
    if (online()) {
      log.payment.info(`robokassa.webhook.proxy`, fields);
      const response = await proxy(path, { json: body });
      if (response.status === HttpStatus.badGateway) {
        log.payment.error(`robokassa.webhook.proxy-failed`, fields);
      }

      return response;
    }
    log.payment.warn(`robokassa.webhook.offline-ack`, fields);

    return new Response(null, { status: HttpStatus.ok });
  });

  return undefined;
};
