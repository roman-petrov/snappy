/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import { replacementModelId, sameModelIds, saveErrorCode } from "./SettingsModelsList.helpers";

describe(`sameModelIds`, () => {
  it(`treats the same ids in another order as equal`, () => {
    expect(sameModelIds([`alpha`, `beta`], [`beta`, `alpha`])).toBe(true);
  });

  it(`rejects a missing id`, () => {
    expect(sameModelIds([`alpha`, `beta`], [`alpha`])).toBe(false);
  });
});

describe(`saveErrorCode`, () => {
  it(`maps an unknown model failure`, () => {
    expect(saveErrorCode(new Error(`unknown model`))).toBe(`unknown`);
  });

  it(`maps a last chat model failure`, () => {
    expect(saveErrorCode(new Error(`last chat model`))).toBe(`lastChat`);
  });

  it(`maps any other failure to save`, () => {
    expect(saveErrorCode(new Error(`network`))).toBe(`save`);
    expect(saveErrorCode(`nope`)).toBe(`save`);
  });
});

describe(`replacementModelId`, () => {
  it(`picks another model that is currently off`, () => {
    expect(replacementModelId([`alpha`, `beta`, `gamma`], [`alpha`], `alpha`)).toBe(`beta`);
  });

  it(`returns undefined when every other model is already on`, () => {
    expect(replacementModelId([`alpha`, `beta`], [`alpha`, `beta`], `alpha`)).toBeUndefined();
  });
});
