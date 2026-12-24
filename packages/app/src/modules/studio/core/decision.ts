/* eslint-disable @typescript-eslint/max-params, @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-use-before-define, functional/no-expression-statements, functional/no-try-statements, no-use-before-define, prefer-named-capture-group, regexp/no-super-linear-backtracking, regexp/no-super-linear-move, regexp/no-unused-capturing-group, regexp/prefer-named-capture-group, unicorn/filename-case, unicorn/no-array-sort, unicorn/prefer-includes-over-repeated-comparisons, unicorn/try-complexity */
import type { StudioMemorySuggestion, StudioScenario } from "./types";

export type DecisionAttachment = { kind: `data` | `image` | `text`; mime?: string; name?: string; size?: number };

export type DecisionOptions = { adapter?: null | StudioDecisionAdapter };

export type JevAdapterOptions = { apiKey?: string; endpoint: string; fetch?: JevFetch; timeoutMs?: number };

export type JevChoiceInput = {
  hint?: string;
  options: readonly { description?: string; id: string; label?: string }[];
  prompt: string;
  task: string;
};

export type JevFetch = (input: Request | string | URL, init?: RequestInit) => Promise<Response>;

export type JevNoulInput = { hint?: string; prompt: string; task: string };

export type JevScoreInput = {
  candidates: readonly { description?: string; id: string; label?: string }[];
  hint?: string;
  prompt: string;
  task: string;
};

export type JevScoreResult = { id: string; score: number }[];

export type RouteDecision = { needsFreshSearch: boolean; scenario: StudioScenario };

export type StudioDecisionAdapter = {
  choice: (input: JevChoiceInput) => Promise<string | undefined>;
  noul: (input: JevNoulInput) => Promise<boolean | undefined>;
  score: (input: JevScoreInput) => Promise<JevScoreResult | undefined>;
};

const cleanEndpoint = (endpoint: string) => endpoint.trim().replace(/\/+$/u, ``);

const postJev = async (
  options: JevAdapterOptions,
  method: `choice` | `noul` | `score`,
  body: unknown,
): Promise<unknown> => {
  const endpoint = cleanEndpoint(options.endpoint);
  if (endpoint === ``) {
    return undefined;
  }
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 1500);
  try {
    const response = await fetchImpl(`${endpoint}/${method}`, {
      body: JSON.stringify(body),
      headers: {
        "Content-Type": `application/json`,
        ...(options.apiKey === undefined || options.apiKey.trim() === ``
          ? {}
          : { Authorization: `Bearer ${options.apiKey.trim()}` }),
      },
      method: `POST`,
      signal: controller.signal,
    });
    if (!response.ok) {
      return undefined;
    }

    return await response.json();
  } catch {
    return undefined;
  } finally {
    clearTimeout(timeout);
  }
};

const recordOf = (value: unknown): Record<string, unknown> =>
  typeof value === `object` && value !== null ? (value as Record<string, unknown>) : {};

/**
 * Optional adapter for a Jev-style decision service (`Choice`, `Score`, `Noul`).
 * Every call is short-timeout and returns `undefined` on any failure; callers
 * always keep a deterministic fallback. Configure it via
 * `localStorage["snappy.studio.jev"] = JSON.stringify({ endpoint, apiKey? })`.
 */
export const JevDecisionAdapter = (options: JevAdapterOptions): StudioDecisionAdapter => ({
  choice: async (input: JevChoiceInput) => {
    const response = recordOf(await postJev(options, `choice`, input));
    const value = response[`result`] ?? response[`choice`] ?? response[`value`];
    if (typeof value !== `string`) {
      return undefined;
    }

    return input.options.some(option => option.id === value) ? value : undefined;
  },
  noul: async (input: JevNoulInput) => {
    const response = recordOf(await postJev(options, `noul`, input));
    const value = response[`result`] ?? response[`value`] ?? response[`answer`];

    return typeof value === `boolean` ? value : undefined;
  },
  score: async (input: JevScoreInput) => {
    const response = recordOf(await postJev(options, `score`, input));
    const raw = Array.isArray(response[`result`]) ? response[`result`] : response[`candidates`];
    if (!Array.isArray(raw)) {
      return undefined;
    }
    const allowed = new Set(input.candidates.map(candidate => candidate.id));

    const parsed = raw
      .map((item): undefined | { id: string; score: number } => {
        const row = recordOf(item);
        const id = row[`id`];
        const score = row[`score`];
        if (typeof id !== `string` || typeof score !== `number` || !Number.isFinite(score) || !allowed.has(id)) {
          return undefined;
        }

        return { id, score: Math.max(0, Math.min(100, score)) };
      })
      .filter((item): item is { id: string; score: number } => item !== undefined);

    return parsed.length > 0 ? parsed : undefined;
  },
});

const configuredAdapter = (): StudioDecisionAdapter | undefined => {
  if (typeof localStorage === `undefined`) {
    return undefined;
  }
  try {
    const raw = localStorage.getItem(`snappy.studio.jev`);
    if (raw === null) {
      return undefined;
    }
    const config = recordOf(JSON.parse(raw));
    const endpoint = config[`endpoint`];
    if (typeof endpoint !== `string` || endpoint.trim() === ``) {
      return undefined;
    }
    const apiKey = config[`apiKey`];

    return JevDecisionAdapter({ ...(typeof apiKey === `string` ? { apiKey } : {}), endpoint });
  } catch {
    return undefined;
  }
};

const resolveAdapter = (options?: DecisionOptions): StudioDecisionAdapter | undefined => {
  if (options?.adapter === null) {
    return undefined;
  }

  return options?.adapter ?? configuredAdapter();
};

const choice = async <T extends string>(
  task: string,
  prompt: string,
  options: readonly { description?: string; id: T; label?: string }[],
  fallback: T,
  hint?: string,
  decisionOptions?: DecisionOptions,
): Promise<T> => {
  const adapter = resolveAdapter(decisionOptions);
  if (adapter === undefined) {
    return fallback;
  }
  try {
    const picked = await adapter.choice({ hint, options, prompt, task });

    return picked !== undefined && options.some(option => option.id === picked) ? (picked as T) : fallback;
  } catch {
    return fallback;
  }
};

const noul = async (
  task: string,
  prompt: string,
  fallback: boolean,
  hint?: string,
  decisionOptions?: DecisionOptions,
): Promise<boolean> => {
  const adapter = resolveAdapter(decisionOptions);
  if (adapter === undefined) {
    return fallback;
  }
  try {
    return (await adapter.noul({ hint, prompt, task })) ?? fallback;
  } catch {
    return fallback;
  }
};

// ---------- Routing ----------

const SCENARIO_IDS: readonly StudioScenario[] = [`ask`, `analytics`, `greeting`, `interior`, `icon`, `logo`, `memory`];

const SCENARIO_LABELS: Record<StudioScenario, string> = {
  analytics: `Данные, таблица, график или отчёт`,
  ask: `Вопрос, поиск информации или подбор`,
  greeting: `Поздравление или открытка`,
  icon: `Иконка или пиктограмма`,
  interior: `Интерьер по фото или описание комнаты`,
  logo: `Логотип или фирменный знак`,
  memory: `Запомнить предпочтение`,
};

const hasData = (attachments: readonly DecisionAttachment[]) =>
  attachments.some(attachment => attachment.kind === `data`);

const hasImage = (attachments: readonly DecisionAttachment[]) =>
  attachments.some(attachment => attachment.kind === `image`);

export const localRoute = (prompt: string, attachments: readonly DecisionAttachment[] = []): RouteDecision => {
  const lower = prompt.toLocaleLowerCase(`ru-RU`);

  const wantsFresh =
    /(найди|подбери|поиск|новост|сейчас|актуальн|курс|цен[аы]|рейтинг|где посмотреть|посоветуй|что нового|сравни)/u.test(
      lower,
    );

  if (parseMemoryCommand(prompt) !== undefined || /^открыть память$/u.test(lower.trim())) {
    return { needsFreshSearch: false, scenario: `memory` };
  }
  if (
    hasData(attachments) ||
    /(csv|таблиц|график|диаграм{2}|аналитик|отч[её]т|статистик|динамик|продаж|выручк|бюджет|метрик)/u.test(lower)
  ) {
    if (hasImage(attachments) && /(интерьер|комнат|передел|мебел|дизайн помещ)/u.test(lower)) {
      return { needsFreshSearch: false, scenario: `interior` };
    }
    if (/(рынок|конкурент|тренд|ис{2}ледуй|обзор рынка)/u.test(lower) && !hasData(attachments)) {
      return { needsFreshSearch: true, scenario: `ask` };
    }

    return { needsFreshSearch: false, scenario: `analytics` };
  }
  if (/(иконк|икону|icon|пиктограм{2}|favicon)/u.test(lower)) {
    return { needsFreshSearch: false, scenario: `icon` };
  }
  if (/(логотип|лого\b|бренд-знак|айдентик|фирмен{2}(ый|ое) (знак|стиль)|wordmark|монограм{2})/u.test(lower)) {
    return { needsFreshSearch: false, scenario: `logo` };
  }
  if (
    /(поздрав|открытк|пожелан|дн(я|ём|ем) рожден|юбиле|свадьб|нов(ым|ый) год|8 март|23 феврал|выпускн)/u.test(lower)
  ) {
    return { needsFreshSearch: false, scenario: `greeting` };
  }
  if (
    hasImage(attachments) &&
    (/(интерьер|комнат|гостин|спальн|кухн|ван{2}|офис|передел|ремонт|мебел|стил[ья]|рас{2}тановк|уютн)/u.test(lower) ||
      lower.trim() === ``)
  ) {
    return { needsFreshSearch: false, scenario: `interior` };
  }
  if (/(интерьер|комнат|гостин|спальн|кухн|передел|ремонт|мебел|дизайн помещ)/u.test(lower)) {
    return { needsFreshSearch: false, scenario: `interior` };
  }

  return { needsFreshSearch: wantsFresh, scenario: `ask` };
};

export const decideRoute = async (
  prompt: string,
  attachments: readonly DecisionAttachment[] = [],
  options?: DecisionOptions,
): Promise<RouteDecision> => {
  const local = localRoute(prompt, attachments);
  if (local.scenario === `memory`) {
    return local;
  }
  const scenario = await choice(
    `route`,
    prompt,
    SCENARIO_IDS.map(id => ({ description: SCENARIO_LABELS[id], id, label: id })),
    local.scenario,
    `Classify the user's task. Attachments: ${attachments.map(item => item.kind).join(`,`) || `none`}.`,
    options,
  );

  return { needsFreshSearch: scenario === `ask` ? local.needsFreshSearch : false, scenario };
};

const AMBIGUOUS_PROMPTS = new Set([
  `help`,
  `не знаю`,
  `помоги`,
  `сделай`,
  `сделай красиво`,
  `сделай что-нибудь`,
  `хочу что-то`,
  `что-нибудь`,
  `что нибудь`,
]);

export const localShouldClarify = (prompt: string, decision: RouteDecision): boolean => {
  const normalized = prompt
    .trim()
    .toLocaleLowerCase(`ru-RU`)
    .replace(/[!.?]+$/u, ``);

  return decision.scenario === `ask` && AMBIGUOUS_PROMPTS.has(normalized);
};

/** Noul-style yes/no decision: ask at most one meaningful question or proceed with defaults. */
export const decideClarify = async (
  prompt: string,
  decision: RouteDecision,
  options?: DecisionOptions,
): Promise<boolean> =>
  noul(
    `clarify`,
    prompt,
    localShouldClarify(prompt, decision),
    `Scenario already guessed as ${decision.scenario}. Return true only when a single short choice is necessary; prefer deciding for the user.`,
    options,
  );

// ---------- Canvas format ----------

export type CanvasFormat = `cards` | `compare` | `gallery` | `report` | `table`;

export const localCanvasFormat = (input: {
  hasCompare?: boolean;
  hasTable?: boolean;
  scenario: StudioScenario;
}): CanvasFormat => {
  if (input.scenario === `analytics`) {
    return `report`;
  }
  if (input.scenario === `interior` || input.hasCompare === true) {
    return `compare`;
  }
  if (input.scenario === `icon` || input.scenario === `logo` || input.scenario === `greeting`) {
    return `gallery`;
  }
  if (input.hasTable === true) {
    return `table`;
  }

  return `cards`;
};

export const decideCanvasFormat = async (
  input: { hasCompare?: boolean; hasTable?: boolean; prompt: string; scenario: StudioScenario },
  options?: DecisionOptions,
): Promise<CanvasFormat> => {
  const formats: readonly CanvasFormat[] = [`cards`, `gallery`, `compare`, `report`, `table`];

  return choice(
    `canvas-format`,
    input.prompt,
    formats.map(id => ({ id, label: id })),
    localCanvasFormat(input),
    `Scenario: ${input.scenario}. hasTable=${input.hasTable === true}. hasCompare=${input.hasCompare === true}.`,
    options,
  );
};

// ---------- Icon style & escalation ----------

export const ICON_STYLE_IDS = [`soft`, `flat`, `line`, `layered`] as const;

export type IconStyleId = (typeof ICON_STYLE_IDS)[number];

export const localIconStyle = (prompt: string): IconStyleId => {
  if (/(3d|объ[ёе]м|soft|мягк)/iu.test(prompt)) {
    return `soft`;
  }
  if (/(контур|line|минимал|тонк)/iu.test(prompt)) {
    return `line`;
  }
  if (/(стекл|glass|сло[йя])/iu.test(prompt)) {
    return `layered`;
  }

  return `flat`;
};

export const decideIconStyle = async (prompt: string, options?: DecisionOptions): Promise<IconStyleId> =>
  choice(
    `icon-style`,
    prompt,
    ICON_STYLE_IDS.map(id => ({ id, label: id })),
    localIconStyle(prompt),
    `Pick the visual style for an app icon.`,
    options,
  );

export type EscalationDecision = { reason: string; target: EscalationTarget };

export type EscalationInput = {
  failedAttempts?: number;
  needsFreshFacts?: boolean;
  promptLength?: number;
  triedWebSearch?: boolean;
};

export type EscalationTarget = `chat` | `webSearch`;

export const localEscalation = (input: EscalationInput): EscalationDecision => {
  if (input.needsFreshFacts === true && input.triedWebSearch !== true) {
    return { reason: `fresh facts need search`, target: `webSearch` };
  }
  if ((input.failedAttempts ?? 0) >= 1 && input.triedWebSearch !== true) {
    return { reason: `previous attempt failed`, target: `webSearch` };
  }
  if ((input.promptLength ?? 0) > 2400 && input.triedWebSearch !== true) {
    return { reason: `long complex brief`, target: `webSearch` };
  }

  return { reason: `base model is enough`, target: `chat` };
};

/** Model escalation is only about freshness/capability/failures, never final quality alone. */
export const decideEscalation = async (
  input: EscalationInput,
  options?: DecisionOptions,
): Promise<EscalationDecision> => {
  const local = localEscalation(input);

  const target = await choice(
    `escalation`,
    JSON.stringify(input),
    [
      { description: `Use the configured chat model`, id: `chat`, label: `chat` },
      { description: `Escalate to the web-search/fallback model`, id: `webSearch`, label: `webSearch` },
    ],
    local.target,
    `Escalate for fresh facts, failures or complexity, never for final quality alone.`,
    options,
  );

  return { reason: target === local.target ? local.reason : `adapter decision`, target };
};

// ---------- Edit mapping & image suitability ----------

export const EDIT_ACTIONS = [`brighter`, `warmer`, `minimal`, `regenerate`, `none`] as const;

export type EditAction = (typeof EDIT_ACTIONS)[number];

export const localEditAction = (prompt: string): EditAction => {
  const lower = prompt.toLocaleLowerCase(`ru-RU`);
  if (/(светл|свет|ярче|осветл|brighter)/u.test(lower)) {
    return `brighter`;
  }
  if (/(тепл|уютн|уют|мягк|warmer)/u.test(lower)) {
    return `warmer`;
  }
  if (/(минимал|убрать лишн|проще|чище|minimal)/u.test(lower)) {
    return `minimal`;
  }
  if (/(ещё вариант|еще вариант|другой вариант|перегенер|заново|regenerate)/u.test(lower)) {
    return `regenerate`;
  }

  return `none`;
};

export const decideEditAction = async (prompt: string, options?: DecisionOptions): Promise<EditAction> =>
  choice(
    `edit-mapping`,
    prompt,
    EDIT_ACTIONS.map(id => ({ id, label: id })),
    localEditAction(prompt),
    `Map a short freeform follow-up into an edit action for the active canvas.`,
    options,
  );

export type ImageSuitability = { note: string; score: number; suitable: boolean };

export type ImageSuitabilityInput = { height?: number; mime: string; name?: string; size?: number; width?: number };

export const localImageSuitability = (input: ImageSuitabilityInput): ImageSuitability => {
  const mime = input.mime.toLocaleLowerCase(`en-US`);
  if (!mime.startsWith(`image/`)) {
    return { note: `Это не изображение — загрузите JPG, PNG или WebP.`, score: 0, suitable: false };
  }
  if (mime === `image/svg+xml`) {
    return { note: `SVG подойдёт как референс, но для переделки комнаты лучше фото.`, score: 50, suitable: true };
  }
  if ((input.size ?? 0) > 25 * 1024 * 1024) {
    return { note: `Файл больше 25 МБ — генерация может не принять его.`, score: 40, suitable: false };
  }
  if (input.width !== undefined && input.height !== undefined) {
    const min = Math.min(input.width, input.height);
    const ratio = Math.max(input.width, input.height) / Math.max(1, min);
    if (min < 480 || ratio > 2.6) {
      return {
        note: `Фото маленькое или слишком вытянутое — лучше кадр от 800 px по короткой стороне.`,
        score: 55,
        suitable: true,
      };
    }

    return { note: `Хороший размер для переделки: ${input.width}×${input.height} px.`, score: 92, suitable: true };
  }

  return { note: `Фото готово к переделке.`, score: 78, suitable: true };
};

export const scoreImageSuitability = async (
  input: ImageSuitabilityInput,
  options?: DecisionOptions,
): Promise<ImageSuitability> => {
  const local = localImageSuitability(input);
  const adapter = resolveAdapter(options);
  if (adapter === undefined) {
    return local;
  }
  try {
    const scored = await adapter.score({
      candidates: [
        { description: `photo is suitable for interior editing`, id: `good`, label: `good` },
        { description: `photo is unsuitable or risky`, id: `bad`, label: `bad` },
      ],
      hint: `Judge whether the image can be used for interior redesign. MIME: ${input.mime}; size: ${input.size ?? `unknown`}; dimensions: ${input.width ?? `?`}x${input.height ?? `?`}.`,
      prompt: input.name ?? `image`,
      task: `image-suitability`,
    });

    const good = scored?.find(item => item.id === `good`)?.score;
    if (good === undefined) {
      return local;
    }
    const normalized = Math.max(0, Math.min(1, good > 1 ? good / 100 : good));

    return {
      note: normalized >= 0.7 ? local.note : `Фото может подойти хуже — лучше дневной свет и кадр комнаты целиком.`,
      score: Math.round(normalized * 100),
      suitable: normalized >= 0.45,
    };
  } catch {
    return local;
  }
};

// ---------- Memory candidate ----------

const memoryCategory = (value: string): string => {
  const lower = value.toLocaleLowerCase(`ru-RU`);
  if (/(цвет|палитр|от{2}ен|син|красн|зел|беж|тёмн|темн|светл|нежн|ярк)/u.test(lower)) {
    return `color`;
  }
  if (/(тон|стил|общен|прост|кратк|подроб|юмор|официальн)/u.test(lower)) {
    return `style`;
  }
  if (/(фильм|кино|музык|книг|сериал|игр|жанр)/u.test(lower)) {
    return `taste`;
  }
  if (/(поздрав|открытк|тост|пожелан)/u.test(lower)) {
    return `greeting`;
  }
  if (/(иконк|логотип|бренд|дизайн|интерьер|комнат|мебел)/u.test(lower)) {
    return `design`;
  }

  return `general`;
};

export const parseMemoryCommand = (prompt: string): StudioMemorySuggestion | undefined => {
  const match = /^\s*(?:запомни|запиши в память|не забывай|учти на будуще{2})[\s!,\-:—]*(?:что\s+)?(.+)$/iu.exec(
    prompt,
  );
  if (match === null) {
    return undefined;
  }
  const value = (match[1] ?? ``).trim().replace(/[!.]+$/u, ``);
  if (value.length < 2) {
    return undefined;
  }
  const category = memoryCategory(value);
  const split = value.split(/\s*[-–—]\s*|\s*:\s*|,\s*/u);
  const label = split.length > 1 ? (split[0] ?? value).trim() : value;
  const detail = split.length > 1 ? split.slice(1).join(`, `).trim() : value;
  const safeLabel = label.length > 48 ? `Предпочтение` : label;

  return {
    category,
    key: `memory-${crypto.randomUUID()}`,
    label: safeLabel === `` ? `Предпочтение` : safeLabel,
    value: detail === `` ? value : detail,
  };
};

const implicitMemory = (prompt: string): StudioMemorySuggestion | undefined => {
  const match =
    /^\s*(?:я\s+)?(люблю|обожаю|предпочитаю|мне нравятся|мне нравится|не люблю|не нравятся|не нравится)\s+(.{3,140})$/iu.exec(
      prompt,
    );
  if (match === null) {
    return undefined;
  }
  const verb = match[1] ?? ``;
  const value = (match[2] ?? ``).trim().replace(/[!.]+$/u, ``);
  if (value === ``) {
    return undefined;
  }
  const negative = verb.startsWith(`не `);

  return {
    category: memoryCategory(value),
    key: `memory-${crypto.randomUUID()}`,
    label: negative ? `Не нравится` : `Нравится`,
    value: negative ? `не ${value}` : value,
  };
};

/**
 * Returns a *candidate* preference that must still be explicitly confirmed in the UI.
 */
export const detectMemoryCandidate = async (
  prompt: string,
  options?: DecisionOptions,
): Promise<StudioMemorySuggestion | undefined> => {
  const explicit = parseMemoryCommand(prompt);
  if (explicit !== undefined) {
    return explicit;
  }
  const implicit = implicitMemory(prompt);
  if (implicit === undefined) {
    return undefined;
  }
  const worth = await noul(
    `memory-candidate`,
    prompt,
    true,
    `Is this a stable user preference worth suggesting to remember? Never save without confirmation.`,
    options,
  );

  return worth ? implicit : undefined;
};

// ---------- Candidate ranking ----------

export type RankCandidate = { description?: string; id: string; label?: string; tags?: string[] };

export type RankedCandidate = { id: string; score: number };

const tokenize = (value: string) =>
  value
    .toLocaleLowerCase(`ru-RU`)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(token => token.length >= 3 && !/^(для|или|как|это|что|чтобы|сделай|создай|нужен|нужна)$/u.test(token));

export const localRankCandidates = (
  candidates: readonly RankCandidate[],
  input: { preferences?: readonly string[]; prompt?: string; selectedId?: string } = {},
): RankedCandidate[] => {
  const promptTokens = new Set(tokenize(input.prompt ?? ``));
  const preferenceTokens = new Set((input.preferences ?? []).flatMap(tokenize));

  return candidates
    .map(candidate => {
      const ownTokens = tokenize(
        [candidate.id, candidate.label ?? ``, candidate.description ?? ``, ...(candidate.tags ?? [])].join(` `),
      );

      const tagText = ownTokens.join(` `);
      const tagSet = new Set(ownTokens);
      const promptHits = [...promptTokens].filter(token => tagSet.has(token)).length;

      const preferenceHits = [...preferenceTokens].filter(
        token => tagSet.has(token) || (token.length >= 4 && tagText.includes(token)),
      ).length;

      return {
        id: candidate.id,
        score:
          (candidate.id === input.selectedId ? 15 : 0) +
          promptHits * 12 +
          preferenceHits * 8 +
          Math.max(0, 4 - candidates.indexOf(candidate)) * 0.5,
      };
    })
    .sort((a, b) => b.score - a.score);
};

export const rankCandidates = async (
  candidates: readonly RankCandidate[],
  input: { preferences?: readonly string[]; prompt?: string; selectedId?: string } = {},
  options?: DecisionOptions,
): Promise<RankedCandidate[]> => {
  const local = localRankCandidates(candidates, input);
  const adapter = resolveAdapter(options);
  if (adapter === undefined || candidates.length < 2) {
    return local;
  }
  try {
    const scored = await adapter.score({
      candidates: candidates.map(candidate => ({
        description: candidate.description,
        id: candidate.id,
        label: candidate.label,
      })),
      hint: `User preferences: ${(input.preferences ?? []).join(`; `) || `none`}. Selected: ${input.selectedId ?? `none`}.`,
      prompt: input.prompt ?? ``,
      task: `candidate-ranking`,
    });
    if (scored === undefined) {
      return local;
    }
    const scores = new Map(scored.map(item => [item.id, item.score]));

    return local.map(item => ({ id: item.id, score: scores.get(item.id) ?? -1 })).sort((a, b) => b.score - a.score);
  } catch {
    return local;
  }
};
