import { describe, expect, it } from "vitest";

import { Env } from "./Env";

describe(`Env`, () => {
  it(`is development unless NODE_ENV is production`, () => {
    expect(Env.dev()).toBe(process.env.NODE_ENV !== `production`);
  });
});
