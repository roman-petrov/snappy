import type { AiModelCost, AiModelItem } from "./Types";

import { AiModels } from "./AiModel";

export type EnabledModels = Record<ModelPurpose, string[]>;

export type ModelChoices = Partial<Record<ModelPurpose, string>>;

export type ModelCostGroupId = `unknown` | AiModelCost;

export type ModelLocale = `en` | `ru`;

export type ModelPurpose = `chat` | `image` | `speechRecognition` | `vision` | `webSearch`;

type ModelToggleResult = { enabled: EnabledModels; ok: true } | { ok: false; reason: `lastChatModel` };

const purposes: readonly ModelPurpose[] = [`chat`, `image`, `vision`, `webSearch`, `speechRecognition`];
const costOrder: readonly ModelCostGroupId[] = [`low`, `medium`, `high`, `unknown`];

const matches = (item: AiModelItem, purpose: ModelPurpose) => {
  if (purpose === `chat`) {
    return item.type === `chat`;
  }
  if (purpose === `image`) {
    return item.type === `image`;
  }
  if (purpose === `vision`) {
    return item.type === `chat` && item.capabilities.input.includes(`image`);
  }
  if (purpose === `webSearch`) {
    return item.type === `chat` && item.capabilities.webSearch === true;
  }

  return item.type === `speech-recognition`;
};

const candidates = (purpose: ModelPurpose) => AiModels.items.filter(item => matches(item, purpose));
const costGroup = (item: AiModelItem): ModelCostGroupId => item.cost ?? `unknown`;
const byName = (left: AiModelItem, right: AiModelItem) => left.name.localeCompare(right.name);

const groups = (list: readonly AiModelItem[]) =>
  costOrder
    .map(cost => ({ cost, items: list.filter(item => costGroup(item) === cost).toSorted(byName) }))
    .filter(group => group.items.length > 0);

const defaultEnabled = (): EnabledModels => {
  const names = (purpose: ModelPurpose) => {
    const list = candidates(purpose);
    const cheap = list.filter(item => item.cost === `low`);

    return (cheap.length > 0 ? cheap : list).map(item => item.name);
  };

  return {
    chat: names(`chat`),
    image: names(`image`),
    speechRecognition: names(`speechRecognition`),
    vision: names(`vision`),
    webSearch: names(`webSearch`),
  };
};

const uniqueCompatible = (purpose: ModelPurpose, ids: readonly string[]) =>
  candidates(purpose)
    .map(item => item.name)
    .filter(name => ids.includes(name));

const normalizeEnabled = (stored?: Partial<Record<ModelPurpose, readonly string[]>>): EnabledModels => {
  const defaults = defaultEnabled();
  if (stored === undefined) {
    return defaults;
  }

  return {
    chat: stored.chat === undefined ? defaults.chat : uniqueCompatible(`chat`, stored.chat),
    image: stored.image === undefined ? defaults.image : uniqueCompatible(`image`, stored.image),
    speechRecognition:
      stored.speechRecognition === undefined
        ? defaults.speechRecognition
        : uniqueCompatible(`speechRecognition`, stored.speechRecognition),
    vision: stored.vision === undefined ? defaults.vision : uniqueCompatible(`vision`, stored.vision),
    webSearch: stored.webSearch === undefined ? defaults.webSearch : uniqueCompatible(`webSearch`, stored.webSearch),
  };
};

const allowed = (purpose: ModelPurpose, enabled: EnabledModels) => {
  const ids = new Set(enabled[purpose]);

  return candidates(purpose).filter(item => ids.has(item.name));
};

const required = (purpose: ModelPurpose) => purpose === `chat`;

const resolve = ({
  enabled,
  preference,
  purpose,
}: {
  enabled: EnabledModels;
  preference?: string;
  purpose: ModelPurpose;
}) => {
  const open = allowed(purpose, enabled);
  if (preference !== undefined && open.some(item => item.name === preference)) {
    return preference;
  }

  const fallback = AiModels.fallback[purpose];
  const fallbackOpen = open.some(item => item.name === fallback.name);
  if (fallbackOpen && (fallback.cost === `low` || fallback.cost === undefined)) {
    return fallback.name;
  }

  const [low] = open.filter(item => item.cost === `low`).toSorted(byName);
  if (low !== undefined) {
    return low.name;
  }
  if (fallbackOpen) {
    return fallback.name;
  }

  const [first] = open.toSorted(byName);

  return first?.name;
};

const toggle = ({
  enabled,
  id,
  on,
  purpose,
}: {
  enabled: EnabledModels;
  id: string;
  on: boolean;
  purpose: ModelPurpose;
}): ModelToggleResult => {
  const current = enabled[purpose];
  const known = candidates(purpose).some(item => item.name === id);
  if (!known) {
    return { enabled, ok: true };
  }

  if (on) {
    if (current.includes(id)) {
      return { enabled, ok: true };
    }

    return { enabled: { ...enabled, [purpose]: uniqueCompatible(purpose, [...current, id]) }, ok: true };
  }

  if (!current.includes(id)) {
    return { enabled, ok: true };
  }

  const next = current.filter(name => name !== id);
  if (required(purpose) && next.length === 0) {
    return { ok: false, reason: `lastChatModel` };
  }

  return { enabled: { ...enabled, [purpose]: next }, ok: true };
};

const description = (item: AiModelItem, purpose: ModelPurpose, locale: ModelLocale): string =>
  item.purposeDescription?.[purpose]?.[locale] ?? item.description[locale];

const title = (item: AiModelItem, locale: ModelLocale) => item.title[locale];

const entry = ({
  enabled,
  preference,
  purpose,
}: {
  enabled: EnabledModels;
  preference?: string;
  purpose: ModelPurpose;
}): [ModelPurpose, string][] => {
  const resolved = resolve({ enabled, preference, purpose });

  return resolved === undefined ? [] : [[purpose, resolved]];
};

export const AiModelChoice = {
  allowed,
  candidates,
  defaultEnabled,
  description,
  entry,
  groups,
  normalizeEnabled,
  purposes,
  required,
  resolve,
  title,
  toggle,
};
