/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/try-complexity */
import { Config } from "@snappy/config";
import { _, Cookie, Json } from "@snappy/core";
import { createHmac, timingSafeEqual } from "node:crypto";

export type SessionPayload = { exp: number };

const cookieName = `snappy-admin`;
const cookiePath = `/api/admin`;
const ttlMs = _.day * _.daysInWeek;
const maxAgeSec = ttlMs / _.second;

const isPayload = (value: unknown): value is SessionPayload =>
  value !== null && _.isObject(value) && `exp` in value && _.isNumber(value.exp);

const signPayload = (payload: SessionPayload) => {
  const body = Buffer.from(Json.stringify(payload)).toString(`base64url`);
  const signature = createHmac(`sha256`, Config.adminSessionSecret()).update(body).digest(`base64url`);

  return `${body}.${signature}`;
};

const parseToken = (token: string): SessionPayload | undefined => {
  const [body, signature] = token.split(`.`);
  if (body === undefined || signature === undefined || body === `` || signature === ``) {
    return undefined;
  }
  const expected = createHmac(`sha256`, Config.adminSessionSecret()).update(body).digest(`base64url`);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return undefined;
  }
  try {
    const payload = Json.parse<unknown>(Buffer.from(body, `base64url`).toString(`utf8`));

    return isPayload(payload) ? payload : undefined;
  } catch {
    return undefined;
  }
};

const credentialsMatch = (username: string, password: string) => {
  const usernameOk =
    username.length === Config.adminUsername().length &&
    timingSafeEqual(Buffer.from(username), Buffer.from(Config.adminUsername()));

  const passwordOk =
    password.length === Config.adminPassword().length &&
    timingSafeEqual(Buffer.from(password), Buffer.from(Config.adminPassword()));

  return usernameOk && passwordOk;
};

const token = (cookie?: string) => Cookie.decoded(cookie, cookieName);

const verify = (cookie?: string) => {
  const value = token(cookie);
  const payload = value === undefined ? undefined : parseToken(value);

  return payload !== undefined && payload.exp > _.now();
};

const issue = () => signPayload({ exp: _.now() + ttlMs });

const apply = (value: string) =>
  new Bun.Cookie(cookieName, value, {
    httpOnly: true,
    maxAge: maxAgeSec,
    path: cookiePath,
    sameSite: `lax`,
    secure: true,
  }).toString();

const clear = () => new Bun.Cookie(cookieName, ``, { maxAge: 0, path: cookiePath }).toString();

export const Session = { apply, clear, credentialsMatch, issue, verify };
