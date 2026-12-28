/* eslint-disable functional/no-expression-statements */
import type { ServerApp } from "@snappy/server-module";

import { Config, ConfigValues } from "@snappy/config";
import { Db } from "@snappy/db";
import { Payment } from "@snappy/payment";
import { Rpc } from "@snappy/rpc/server";

import { Balance } from "./Balance";
import { BalancePayment } from "./BalancePayment";
import { BetterAuth } from "./BetterAuth";
import { AiTunnelProxy, RobokassaWebhook } from "./billing";
import { Feed } from "./Feed";
import { Images } from "./Images";
import { PaymentLog } from "./PaymentLog";
import { RpcContract } from "./RpcContract";
import { Session } from "./Session";
import { SharedConfig } from "./SharedConfig";
import { UserSettings } from "./UserSettings";

export type AppConfig = { app: ServerApp };

export const App = async ({ app }: AppConfig) => {
  const db = Db(Config.dbUrl());
  const balance = Balance(db);
  const config = SharedConfig();
  const settings = UserSettings(db);
  const feed = Feed(db);
  const betterAuth = BetterAuth({ balance, db });

  const payment = Payment({
    credentials: {
      isTest: !ConfigValues.production(),
      merchantLogin: Config.roboKassaMerchantLogin(),
      password1: Config.roboKassaPassword1(),
      password2: Config.roboKassaPassword2(),
    },
    type: `robo-kassa`,
  });

  const paymentLog = PaymentLog(db);
  const billing = BalancePayment({ balance, db, payment, paymentLog });

  app.route([`GET`, `POST`], `/api/auth/*`, async (request, context) => {
    const headers = new Headers(request.headers);
    headers.set(`x-forwarded-for`, context.ip);
    const authRequest = new Request(request, { headers });

    return betterAuth.handler(authRequest);
  });

  await AiTunnelProxy(app, { balance, betterAuth, db });

  Rpc.mount(app, RpcContract, {
    context: async ({ req }) => Session.context(betterAuth, req.headers, db),
    modules: { balance, billing, config, feed, settings },
    userId: ({ dbUser }) => dbUser.id,
  });

  Images.mount({ app, betterAuth, db });

  await RobokassaWebhook(app, { balancePayment: billing, payment });
};
