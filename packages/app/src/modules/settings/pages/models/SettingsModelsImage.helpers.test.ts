/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import { imageQualityAfterSaveError } from "./SettingsModelsImage.helpers";

describe(`imageQualityAfterSaveError`, () => {
  it(`restores the confirmed quality when the failed write is still current`, () => {
    expect(imageQualityAfterSaveError(1, 1, `auto`, `hd`)).toBe(`auto`);
  });

  it(`keeps the latest quality after a later write`, () => {
    expect(imageQualityAfterSaveError(1, 2, `auto`, `high`)).toBe(`high`);
  });
});
