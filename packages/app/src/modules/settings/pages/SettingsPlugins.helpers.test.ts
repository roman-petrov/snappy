/* @vitest-environment node */
import type { TaskPluginInfo } from "@snappy/tasks";

import { describe, expect, it } from "vitest";

import { optionalEnabledPluginIds, pluginsAfterSaveError, togglePlugin } from "./SettingsPlugins.helpers";

const plugin = (patch: Partial<TaskPluginInfo> & Pick<TaskPluginInfo, `id`>): TaskPluginInfo => ({
  description: `About ${patch.id}`,
  enabled: true,
  name: patch.id,
  ...patch,
});

describe(`togglePlugin`, () => {
  it(`flips an optional plugin`, () => {
    const next = togglePlugin(
      [plugin({ id: `base`, required: true }), plugin({ enabled: true, id: `alpha` })],
      `alpha`,
    );

    expect(next).toStrictEqual([plugin({ id: `base`, required: true }), plugin({ enabled: false, id: `alpha` })]);
  });

  it(`leaves a required plugin unchanged`, () => {
    const current = [plugin({ id: `base`, required: true }), plugin({ id: `alpha` })];

    expect(togglePlugin(current, `base`)).toStrictEqual(current);
  });
});

describe(`optionalEnabledPluginIds`, () => {
  it(`keeps enabled optional plugins and drops required ones`, () => {
    expect(
      optionalEnabledPluginIds([
        plugin({ id: `base`, required: true }),
        plugin({ enabled: true, id: `alpha` }),
        plugin({ enabled: false, id: `beta` }),
      ]),
    ).toStrictEqual([`alpha`]);
  });
});

describe(`pluginsAfterSaveError`, () => {
  it(`keeps the recovered list when the failed write is still current`, () => {
    const recovered = [plugin({ enabled: true, id: `alpha` })];
    const previous = [plugin({ enabled: false, id: `alpha` })];

    expect(pluginsAfterSaveError(1, 1, recovered, previous)).toStrictEqual(recovered);
  });

  it(`falls back to the previous list when recovery failed and the write is still current`, () => {
    const previous = [plugin({ enabled: true, id: `alpha` })];

    expect(pluginsAfterSaveError(1, 1, undefined, previous)).toStrictEqual(previous);
  });

  it(`ignores a late recovered list after a later write`, () => {
    const recovered = [plugin({ enabled: true, id: `alpha` }), plugin({ enabled: true, id: `beta` })];
    const previous = [plugin({ enabled: false, id: `alpha` }), plugin({ enabled: false, id: `beta` })];

    expect(pluginsAfterSaveError(1, 2, recovered, previous)).toBeUndefined();
  });
});
