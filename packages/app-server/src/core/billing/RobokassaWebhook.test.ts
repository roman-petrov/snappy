/* @vitest-environment node */
/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
/* eslint-disable @typescript-eslint/no-floating-promises */
import type { PaymentProvider } from "@snappy/payment";

import { HttpStatus } from "@snappy/core";
import { ServerApp } from "@snappy/server-module";
import { describe, expect, it, vi } from "vitest";

import type { BalancePayment } from "../BalancePayment";

import { TestRequest } from "../test/Request";
import { RobokassaWebhook } from "./RobokassaWebhook";

const { allowsIp, production } = vi.hoisted(() => ({ allowsIp: vi.fn(() => true), production: vi.fn(() => true) }));

vi.mock(`@snappy/config`, () => ({
  Config: { tunnelKey: () => `k` },
  ConfigValues: { prodHost: `prod.example`, production },
}));

vi.mock(`@snappy/log`, () => {
  const channel = () => ({ error: vi.fn(), info: vi.fn(), warn: vi.fn() });
  const root = { ai: channel(), auth: channel(), payment: channel() };

  return { Log: { ...root, withFields: () => root } };
});

vi.mock(`@snappy/payment`, () => ({ RobokassaConfig: { allowsIp } }));

const payment = (ok: boolean): PaymentProvider =>
  ({
    parseWebhook: vi.fn(() =>
      ok ? { ok: true as const, paymentId: `1` } : { code: `invalid-webhook-payload` as const, ok: false as const },
    ),
  }) as unknown as PaymentProvider;

const balancePayment = (body: string | undefined = `OK1`): BalancePayment =>
  ({ webhook: vi.fn().mockResolvedValue(body) }) as unknown as BalancePayment;

const hub = async (ok = true) => {
  production.mockReturnValue(true);
  allowsIp.mockReturnValue(true);
  const app = ServerApp();
  await RobokassaWebhook(app, { balancePayment: balancePayment(), payment: payment(ok) });

  return TestRequest(app);
};

describe(`RobokassaWebhook`, () => {
  it(`handles locally in Dev`, async () => {
    production.mockReturnValue(false);
    allowsIp.mockReturnValue(true);
    const app = ServerApp();
    const client = await RobokassaWebhook(app, { balancePayment: balancePayment(), payment: payment(true) });
    const request = TestRequest(app);
    const response = await request(`/api/webhooks/robokassa`, { method: `POST`, payload: { a: 1 } });

    expect(response.statusCode).toBe(HttpStatus.ok);
    expect(response.body).toBe(`OK1`);

    client?.stop();
  });

  it(`handles locally on hub when signature is valid`, async () => {
    const request = await hub(true);
    const response = await request(`/api/webhooks/robokassa`, { method: `POST`, payload: { a: 1 } });

    expect(response.statusCode).toBe(HttpStatus.ok);
    expect(response.body).toBe(`OK1`);
  });

  it(`returns empty ok on hub when signature is invalid and tunnel is offline`, async () => {
    const request = await hub(false);
    const response = await request(`/api/webhooks/robokassa`, { method: `POST`, payload: { a: 1 } });

    expect(response.statusCode).toBe(HttpStatus.ok);
    expect(response.body).toBe(``);
  });

  it(`rejects unauthorized IPs on hub`, async () => {
    production.mockReturnValue(true);
    allowsIp.mockReturnValue(false);
    const app = ServerApp();
    await RobokassaWebhook(app, { balancePayment: balancePayment(), payment: payment(true) });
    const request = TestRequest(app);
    const response = await request(`/api/webhooks/robokassa`, { method: `POST` });

    expect(response.statusCode).toBe(HttpStatus.forbidden);
  });
});
