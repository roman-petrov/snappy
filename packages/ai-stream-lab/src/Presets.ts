import type { AiStreamTheme } from "@snappy/ai-stream";

import type { FixtureId } from "./Fixtures";
import type { ProfileId } from "./Profiles";

export type Preset = { fixture: FixtureId; profile: ProfileId; theme: AiStreamTheme };

export type PresetId =
  `all` | `flicker-code` | `flicker-emphasis` | `flicker-list` | `flicker-table` | `modes` | `perf` | `table-hang`;

export const PresetIds = [
  `flicker-emphasis`,
  `flicker-code`,
  `flicker-table`,
  `flicker-list`,
  `table-hang`,
  `perf`,
  `modes`,
  `all`,
] as const;

export const Presets = {
  "flicker-code": { fixture: `code`, profile: `cut-code`, theme: `chat` },
  "flicker-emphasis": { fixture: `emphasis`, profile: `cut-emphasis`, theme: `chat` },
  "flicker-list": { fixture: `lists`, profile: `cut-list`, theme: `chat` },
  "flicker-table": { fixture: `table`, profile: `cut-table`, theme: `chat` },
  "modes": { fixture: `showcase`, profile: `token`, theme: `chat` },
  "perf": { fixture: `lists`, profile: `burst`, theme: `chat` },
  "table-hang": { fixture: `table`, profile: `hang-mid`, theme: `chat` },
} as const satisfies Record<Exclude<PresetId, `all`>, Preset>;

export const SuitePresets = [
  Presets[`flicker-emphasis`],
  Presets[`flicker-code`],
  Presets[`flicker-table`],
  Presets[`flicker-list`],
  Presets[`table-hang`],
  Presets.perf,
  Presets.modes,
  { ...Presets.modes, theme: `reasoning` as const },
] as const;
