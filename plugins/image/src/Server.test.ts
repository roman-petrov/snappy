/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import plugin from "./Server";

describe(`match`, () => {
  it(`scores image goals and ignores unrelated words that only contain a stem`, () => {
    const { match } = plugin;
    if (match === undefined) {
      throw new Error(`missing match`);
    }

    expect(match({ goal: `Сделай открытку маме` })).toBe(10);
    expect(match({ goal: `draw a cat` })).toBe(10);
    expect(match({ goal: `Explain image compression` })).toBe(0);
    expect(match({ goal: `Сравни логотипы компаний` })).toBe(0);
    expect(match({ goal: `discard the draft` })).toBe(0);
    expect(match({ goal: `wildcard search` })).toBe(0);
    expect(match({ goal: `iconic design notes` })).toBe(0);
    expect(match({ goal: `Найди фильмы на вечер` })).toBe(0);
  });
});
