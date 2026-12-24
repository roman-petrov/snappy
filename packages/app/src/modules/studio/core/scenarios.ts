/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/no-use-before-define, @typescript-eslint/strict-boolean-expressions, functional/immutable-data, functional/no-expression-statements, functional/no-promise-reject, functional/no-try-statements, no-duplicate-imports, no-use-before-define, prefer-named-capture-group, regexp/no-dupe-disjunctions, regexp/no-super-linear-move, regexp/no-unused-capturing-group, regexp/prefer-named-capture-group, unicorn/consistent-destructuring, unicorn/filename-case, unicorn/try-complexity */
import type { StudioAiRuntime } from "./ai";
import type {
  StudioAiContext,
  StudioAsset,
  StudioBlock,
  StudioChartKind,
  StudioMemorySuggestion,
  StudioTableSpec,
} from "./types";

import {
  completeText,
  extractJson,
  fileFromImageUrl,
  generateImageDataUrl,
  promptWithAttachments,
  studioSystemPrompt,
} from "./ai";
import { analyticsInsights, buildChartData, coerceTable, parseDelimited, SAMPLE_TABLES, tableToCsv } from "./data";
import { localIconStyle } from "./decision";
import {
  extractBrandName,
  generateIconConcepts,
  generateLogoConcepts,
  GREETING_PALETTES,
  GREETING_TEMPLATES,
  INTERIOR_STYLES,
  PALETTES,
  renderGreetingCard,
} from "./generators";

export type ScenarioResult = {
  blocks: StudioBlock[];
  data: Record<string, unknown>;
  memories?: StudioMemorySuggestion[];
  selected?: Record<string, string>;
  suggestions?: string[];
  title: string;
};

export type ScenarioRuntime = {
  ai: StudioAiRuntime;
  context: StudioAiContext;
  persistImage: (dataUrl: string, prompt: string) => Promise<string>;
};

export const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

const record = (value: unknown): Record<string, unknown> =>
  typeof value === `object` && value !== null ? (value as Record<string, unknown>) : {};

const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const text = (value: unknown, fallback = ``) => (typeof value === `string` ? value : fallback);
const words = (value: string) => value.toLocaleLowerCase(`ru-RU`);

const heading = (title: string, subtitle?: string): StudioBlock => ({
  id: uid(`heading`),
  subtitle,
  title,
  type: `heading`,
});

const note = (content: string, tone?: `info` | `success` | `warning`): StudioBlock => ({
  id: uid(`status`),
  text: content,
  tone,
  type: `status`,
});

const markSelectedAssets = (generated: StudioAsset[], selectedId?: string) => {
  const effective = generated.some(asset => asset.id === selectedId) ? selectedId : generated[0]?.id;

  return generated.map(asset => ({ ...asset, selected: asset.id === effective }));
};

const paletteChoices = (palettes: typeof PALETTES, action: string, selected?: string): StudioBlock => ({
  action,
  colors: palettes.map(palette => ({
    colors: palette.colors,
    hex: palette.colors[0] ?? `#6366f1`,
    id: palette.id,
    name: palette.name,
  })),
  id: uid(`swatches`),
  label: `Палитра`,
  selected,
  type: `swatches`,
});

// ---------- Memory command ----------

export const memoryResult = (suggestion: StudioMemorySuggestion, saved: boolean): ScenarioResult => ({
  blocks: [
    heading(saved ? `Запомнила` : `Не стала запоминать`, saved ? `Предпочтение сохранено в профиле` : undefined),
    note(`${suggestion.label}: ${suggestion.value}`, saved ? `success` : `info`),
    note(`Изменить или удалить это предпочтение можно в разделе «Память».`, `info`),
  ],
  data: {},
  suggestions: [`Открыть память`, `Начать новую задачу`],
  title: saved ? `Запомнить предпочтение` : `Предпочтение`,
});

export const isMemoryOpenPrompt = (prompt: string) => /^\s*открыть память\s*$/iu.test(prompt);

// ---------- Ask / research ----------

type AskCard = {
  badge?: string;
  description?: string;
  emoji?: string;
  meta?: string[];
  subtitle?: string;
  title: string;
  url?: string;
};

type AskPayload = {
  answer?: string;
  cards?: AskCard[];
  comparison?: { columns?: string[]; rows?: (number | string)[][]; title?: string };
  followUps?: string[];
  keyPoints?: string[];
  sources?: { note?: string; title?: string; url?: string }[];
  title?: string;
};

const parseCards = (value: unknown): AskCard[] =>
  list(value)
    .map((item): AskCard | undefined => {
      const row = record(item);
      const title = text(row[`title`]).trim();
      if (title === ``) {
        return undefined;
      }
      const meta = list(row[`meta`])
        .map(entry => text(entry).trim())
        .filter(entry => entry !== ``);

      const url = text(row[`url`]).trim();

      return {
        ...(text(row[`badge`]).trim() === `` ? {} : { badge: text(row[`badge`]).trim() }),
        ...(text(row[`description`]).trim() === `` ? {} : { description: text(row[`description`]).trim() }),
        ...(text(row[`emoji`]).trim() === `` ? {} : { emoji: text(row[`emoji`]).trim() }),
        ...(meta.length === 0 ? {} : { meta }),
        ...(text(row[`subtitle`]).trim() === `` ? {} : { subtitle: text(row[`subtitle`]).trim() }),
        title,
        ...(url === `` ? {} : { url }),
      };
    })
    .filter((item): item is AskCard => item !== undefined);

export const runAsk = async (
  runtime: ScenarioRuntime,
  prompt: string,
  attachments: StudioAiContext[`attachments`],
  needsFreshSearch: boolean,
): Promise<ScenarioResult> => {
  const images = attachments.filter(file => file.kind === `image`).map(file => file.dataUrl);

  const system = studioSystemPrompt(
    runtime.context,
    `Сейчас ты отвечаешь на вопрос и, когда это уместно, помогаешь выбрать. Верни только JSON без пояснений и markdown:
{"title":"короткий заголовок","answer":"1–3 предложения по делу","keyPoints":["до 4 коротких фактов"],"cards":[{"title":"название","subtitle":"подзаголовок","description":"1–2 предложения","meta":["рейтинг/год/источник"],"badge":"до 3 слов","emoji":"эмодзи","url":"ссылка если есть"}],"comparison":{"title":"...","columns":["..."],"rows":[["..."]]},"sources":[{"title":"...","url":"https://...","note":"что подтверждает"}],"followUps":["2–3 коротких следующих шага"]}.
Правила: карточки используй для подборок (4–6 штук), сравнение — для сопоставления, sources — только реальные страницы, которые ты действительно использовал. Не придумывай рейтинги, цены, годы и ссылки. Если точных данных нет — не указывай их. Для рекомендаций укажи в meta только подтверждённые факты с источником. Не используй markdown внутри JSON.`,
  );

  const raw = await completeText(runtime.ai, {
    images,
    system,
    user: promptWithAttachments(
      prompt,
      attachments.filter(file => file.kind !== `image`),
    ),
    webSearch: needsFreshSearch,
  });

  const parsed = extractJson<AskPayload>(raw);
  if (parsed === undefined) {
    return {
      blocks: [note(raw.trim() === `` ? `Не удалось получить ответ. Попробуйте переформулировать.` : raw.trim())],
      data: {},
      suggestions: [`Найди в интернете`, `Сделай короче`],
      title: prompt.slice(0, 48),
    };
  }

  const title = text(parsed.title).trim() || prompt.slice(0, 60);
  const blocks: StudioBlock[] = [];
  const answer = text(parsed.answer).trim();
  if (answer !== ``) {
    blocks.push({ id: uid(`answer`), text: answer, type: `text` });
  }
  const points = list(parsed.keyPoints)
    .map(point => text(point).trim())
    .filter(point => point !== ``);
  if (points.length > 0) {
    blocks.push({ id: uid(`points`), text: points.map(point => `• ${point}`).join(`\n`), type: `text` });
  }
  const cards = parseCards(parsed.cards);
  if (cards.length > 0) {
    blocks.push({
      id: uid(`cards`),
      items: cards.map((card, index) => ({ ...card, id: `card-${index}` })),
      type: `cards`,
    });
  }
  const comparison = record(parsed.comparison);

  const columns = list(comparison[`columns`])
    .map(column => text(column))
    .filter(column => column !== ``);

  const rows = list(comparison[`rows`])
    .map(row => list(row).map(cell => (typeof cell === `number` ? cell : text(cell))))
    .filter(row => row.length > 0);
  if (columns.length > 0 && rows.length > 0) {
    blocks.push({
      columns,
      id: uid(`table`),
      rows,
      ...(text(comparison[`title`]).trim() === `` ? {} : { title: text(comparison[`title`]).trim() }),
      type: `table`,
    });
  }

  const sources = list(parsed.sources)
    .map(source => {
      const row = record(source);
      const url = text(row[`url`]).trim();
      if (!/^https?:\/\//u.test(url)) {
        return undefined;
      }

      return {
        ...(text(row[`note`]).trim() === `` ? {} : { note: text(row[`note`]).trim() }),
        title: text(row[`title`]).trim() || url,
        url,
      };
    })
    .filter((source): source is { note?: string; title: string; url: string } => source !== undefined);

  const cardLinks = cards
    .filter(card => card.url !== undefined && /^https?:\/\//u.test(card.url))
    .map(card => ({ title: card.title, url: card.url ?? `` }));

  const allSources = [...sources, ...cardLinks.filter(link => !sources.some(source => source.url === link.url))];
  if (allSources.length > 0) {
    blocks.push({ id: uid(`sources`), items: allSources, type: `sources` });
  }

  const followUps = list(parsed.followUps)
    .map(item => text(item).trim())
    .filter(item => item !== ``)
    .slice(0, 3);

  return {
    blocks,
    data: { answer, needsFreshSearch },
    suggestions: followUps.length > 0 ? followUps : [`Сравни варианты`, `Добавь подробности`],
    title,
  };
};

// ---------- Greeting ----------

export type GreetingData = {
  occasion: string;
  paletteId: string;
  recipient: string;
  signature: string;
  templateId: string;
  title: string;
  variantId: string;
  variants: GreetingVariant[];
};

export type GreetingVariant = { id: string; label: string; text: string };

const greetingDefaults = (prompt: string) => {
  const lower = words(prompt);
  if (/(смешн|шут|прикол|друз|весел|молод)/u.test(lower)) {
    return { paletteId: `contrast`, templateId: `bold` };
  }
  if (/(офиц|кол{2}ег|руковод|делов|сдержан|элегант)/u.test(lower)) {
    return { paletteId: `elegant`, templateId: `minimal` };
  }
  if (/(нежн|любим|мам|бабушк|тепл|душевн|романт)/u.test(lower)) {
    return { paletteId: `warm`, templateId: `elegant` };
  }

  return { paletteId: `warm`, templateId: `elegant` };
};

export const greetingCanvas = (data: GreetingData): StudioBlock[] => {
  const variant = data.variants.find(item => item.id === data.variantId) ?? data.variants[0];
  const palette = GREETING_PALETTES.find(item => item.id === data.paletteId) ?? GREETING_PALETTES[0];
  const template = GREETING_TEMPLATES.find(item => item.id === data.templateId) ?? GREETING_TEMPLATES[0];
  if (variant === undefined) {
    return [];
  }
  const svg = renderGreetingCard({
    message: variant.text,
    occasion: data.occasion,
    paletteId: palette?.id ?? `warm`,
    recipient: data.recipient,
    signature: data.signature,
    templateId: template?.id ?? `elegant`,
  });

  const card: StudioAsset = {
    description: `${variant.label} · ${palette?.name ?? ``} · ${template?.label ?? ``}`,
    height: 1500,
    id: `greeting-card`,
    kind: `svg`,
    label: `Открытка`,
    meta: [`1200×1500`, `SVG · PNG · JPG · WebP`],
    svg,
    width: 1200,
  };

  return [
    heading(data.title, `Тексты готовы — выберите вариант и оформите открытку`),
    {
      action: `greeting:variant`,
      hint: `Нажмите на вариант, чтобы обновить открытку`,
      id: uid(`greeting-variants`),
      options: data.variants.map(item => ({
        description: item.text,
        emoji: item.id === data.variantId ? `✓` : `✉️`,
        id: item.id,
        label: item.label,
      })),
      prompt: `Вариант поздравления`,
      type: `choice`,
      value: data.variantId,
    },
    {
      action: `greeting:palette`,
      colors: GREETING_PALETTES.map(item => ({
        colors: [item.from, item.accent, item.to],
        hex: item.accent,
        id: item.id,
        name: item.name,
      })),
      id: uid(`greeting-palette`),
      label: `Цвет открытки`,
      selected: data.paletteId,
      type: `swatches`,
    },
    {
      action: `greeting:template`,
      id: uid(`greeting-template`),
      options: GREETING_TEMPLATES.map(item => ({ id: item.id, label: item.label })),
      prompt: `Шаблон`,
      type: `choice`,
      value: data.templateId,
    },
    { id: uid(`greeting-gallery`), items: [card], type: `gallery` },
    note(`Открытку можно скачать в SVG, PNG, JPG или WebP и пересобрать в другом размере в студии экспорта.`, `info`),
  ];
};

export const greetingMemories = (data: GreetingData): StudioMemorySuggestion[] => {
  const variant = data.variants.find(item => item.id === data.variantId);
  if (variant === undefined) {
    return [];
  }

  return [
    {
      category: `greeting`,
      key: `greeting-tone`,
      label: `Тон поздравлений`,
      value: variant.label.toLocaleLowerCase(`ru-RU`),
    },
  ];
};

export const runGreeting = async (runtime: ScenarioRuntime, prompt: string): Promise<ScenarioResult> => {
  const preferences = runtime.context.preferences
    .filter(item => item.category === `greeting` || item.category === `style`)
    .map(item => `${item.label}: ${item.value}`)
    .join(`; `);

  const system = studioSystemPrompt(
    runtime.context,
    `Ты помогаешь написать поздравление. Верни только JSON:
{"title":"короткий заголовок","recipient":"кому (например, «Маме» или имя)","occasion":"повод","signature":"подпись или пустая строка, если её не просили","variants":[{"id":"warm","label":"Тёплый","text":"готовый текст без markdown"},{"id":"short","label":"Короткий","text":"..."},{"id":"formal","label":"Красивый","text":"..."}]}.
Сделай 3 разных по настроению готовых варианта: тёплый, короткий и более литературный/официальный. Не используй шаблонные пустые места вроде [Имя], если имя не дано — формулируй естественно без него. Учитывай повод, получателя, тон и длину из запроса. Не добавляй факты о человеке, которых нет в запросе.`,
  );

  const raw = await completeText(runtime.ai, {
    system: `${system}${preferences === `` ? `` : `\n\nЧасто выбираемый тон: ${preferences}`}`,
    user: prompt,
  });

  const parsed = record(extractJson(raw));

  const variants = list(parsed[`variants`])
    .map((item, index): GreetingVariant | undefined => {
      const row = record(item);
      const body = text(row[`text`]).trim();
      if (body === ``) {
        return undefined;
      }
      const labels = [`Тёплый`, `Короткий`, `Красивый`];

      return {
        id: text(row[`id`]).trim() || `variant-${index + 1}`,
        label: text(row[`label`]).trim() || (labels[index] ?? `Вариант ${index + 1}`),
        text: body,
      };
    })
    .filter((item): item is GreetingVariant => item !== undefined);
  if (variants.length === 0) {
    return {
      blocks: [note(raw.trim() === `` ? `Не получилось подготовить поздравление. Попробуйте ещё раз.` : raw.trim())],
      data: {},
      suggestions: [`Поздравь маму с днём рождения, тепло и без пафоса`],
      title: `Поздравление`,
    };
  }

  const defaults = greetingDefaults(prompt);
  const lower = words(prompt);

  const paletteFromPrompt = /(син|голуб|морск|свеж)/u.test(lower)
    ? `fresh`
    : /(чёрн|черн|контраст|ярк|графич)/u.test(lower)
      ? `contrast`
      : /(розов|мечт|воздушн|пудр)/u.test(lower)
        ? `dream`
        : defaults.paletteId;

  const data: GreetingData = {
    occasion: text(parsed[`occasion`]).trim(),
    paletteId: paletteFromPrompt,
    recipient: text(parsed[`recipient`]).trim(),
    signature: text(parsed[`signature`]).trim(),
    templateId: defaults.templateId,
    title: text(parsed[`title`]).trim() || `Поздравление`,
    variantId: variants[0]?.id ?? `warm`,
    variants,
  };

  return {
    blocks: greetingCanvas(data),
    data: data as unknown as Record<string, unknown>,
    memories: greetingMemories(data),
    title: data.title,
  };
};

// ---------- Icon ----------

export const ICON_STYLES = [
  { description: `Мягкие формы, лёгкий объём и аккуратные блики`, emoji: `🫧`, id: `soft`, label: `Soft` },
  { description: `Плоская графика, максимум читаемости`, emoji: `🔷`, id: `flat`, label: `Flat` },
  { description: `Тонкий контур, минимализм`, emoji: `✏️`, id: `line`, label: `Line` },
  { description: `Слои и стеклянные акценты`, emoji: `✨`, id: `layered`, label: `Layered` },
];

type IconData = { paletteId: string; prompt: string; styleId: string };

type LogoData = { direction: string; name: string; paletteId: string; prompt: string };

const paletteFromPrompt = (prompt: string) => {
  const lower = words(prompt);
  if (/(син|голуб|морск|океан|tech|техно)/u.test(lower)) {
    return `ocean`;
  }
  if (/(зел|эко|природ|растен|лист|forest)/u.test(lower)) {
    return `forest`;
  }
  if (/(огн|красн|оранж|энерг|ярк|ember)/u.test(lower)) {
    return `ember`;
  }
  if (/(розов|конфет|ярк|игр|candy|детск)/u.test(lower)) {
    return `candy`;
  }
  if (/(беж|песоч|тёпл|тепл|кофей|уют|sand)/u.test(lower)) {
    return `sand`;
  }
  if (/(чёрн|черн|моно|минимал|графич|mono)/u.test(lower)) {
    return `mono`;
  }
  if (/(фиолет|ноч|тёмн|темн|премиум|night|люкс)/u.test(lower)) {
    return `night`;
  }

  return `aurora`;
};

const iconDataFrom = (prompt: string, paletteId?: string, styleId?: string): IconData => ({
  paletteId: paletteId ?? paletteFromPrompt(prompt),
  prompt,
  styleId: styleId ?? localIconStyle(prompt),
});

const iconCanvas = (data: IconData, selectedId?: string): { assets: StudioAsset[]; blocks: StudioBlock[] } => {
  const generated = generateIconConcepts({
    count: 4,
    paletteId: data.paletteId,
    prompt: data.prompt,
    style: data.styleId,
  });

  const assets = markSelectedAssets(generated, selectedId);
  const motifLabel = assets[0]?.label.split(` · `)[0] ?? `Иконка`;

  return {
    assets,
    blocks: [
      heading(`Иконка: ${motifLabel}`, `4 концепта — выберите направление и меняйте палитру без перегенерации`),
      {
        action: `icon:style`,
        hint: `Стиль можно переключить в любой момент`,
        id: uid(`icon-style`),
        options: ICON_STYLES.map(style => ({
          description: style.description,
          emoji: style.emoji,
          id: style.id,
          label: style.label,
        })),
        prompt: `Стиль`,
        type: `choice`,
        value: data.styleId,
      },
      paletteChoices(PALETTES, `icon:palette`, data.paletteId),
      {
        action: `icon:select`,
        hint: `Нажмите на концепт, чтобы выбрать его`,
        id: uid(`icon-gallery`),
        items: assets,
        type: `gallery`,
      },
      {
        id: uid(`icon-actions`),
        items: [
          { emoji: `🎲`, id: `new-concepts`, label: `Другие концепты`, primary: true },
          { emoji: `✏️`, id: `new-style`, label: `Сменить стиль` },
        ],
        type: `actions`,
      },
      {
        id: uid(`icon-spec`),
        items: [
          { label: `Формат`, value: `SVG + PNG / JPG / WebP` },
          { label: `Размеры`, value: `16, 24, 32, 64, 128, 256, 512 px` },
          { label: `Фон`, value: `Прозрачный или цветной` },
          { label: `Проверка`, value: `Читаемость в 16–32 px` },
        ],
        title: `Что в результате`,
        type: `spec`,
      },
    ],
  };
};

const iconResult = (data: IconData, selectedId?: string): ScenarioResult => {
  const { assets, blocks } = iconCanvas(data, selectedId);
  const selected = assets.find(asset => asset.selected)?.id ?? selectedId;
  const motifLabel = assets[0]?.label.split(` · `)[0] ?? `Иконка`;

  return {
    blocks,
    data,
    memories: [
      {
        category: `design`,
        key: `icon-palette`,
        label: `Палитра для иконок`,
        value: PALETTES.find(item => item.id === data.paletteId)?.name ?? data.paletteId,
      },
    ],
    selected: {
      ...(selected === undefined ? {} : { concept: selected }),
      palette: data.paletteId,
      style: data.styleId,
    },
    suggestions: [`Иконка для приложения заметок в стиле flat`, `Сделай набор иконок для меню`],
    title: `Иконка: ${motifLabel}`,
  };
};

export const runIcon = (prompt: string, styleId?: string): ScenarioResult =>
  iconResult(iconDataFrom(prompt, undefined, styleId));

export const updateIcon = (
  current: IconData,
  action: string,
  value: string,
  selectedId?: string,
): ScenarioResult | undefined => {
  if (action === `icon:style`) {
    return iconResult({ ...current, styleId: value }, selectedId);
  }
  if (action === `icon:palette`) {
    return iconResult({ ...current, paletteId: value }, selectedId);
  }
  if (action === `icon:select`) {
    return iconResult(current, value);
  }
  if (action === `new-style`) {
    const index = ICON_STYLES.findIndex(style => style.id === current.styleId);
    const next = ICON_STYLES[(index + 1) % ICON_STYLES.length]?.id ?? `flat`;

    return iconResult({ ...current, styleId: next }, selectedId);
  }
  if (action === `new-concepts`) {
    const index = PALETTES.findIndex(item => item.id === current.paletteId);
    const next = PALETTES[(index + 1) % PALETTES.length]?.id ?? `aurora`;
    const seed = payloadSeed(current);

    return iconResult({ ...current, paletteId: next, prompt: `${current.prompt} ${seed}` }, selectedId);
  }

  return undefined;
};

const payloadSeed = (data: IconData) => {
  const current = /\s+(\d+)$/u.exec(data.prompt)?.[1];

  return `${Number(current ?? 0) + 1}`;
};

// ---------- Logo ----------

const LOGO_DIRECTIONS = [
  { description: `Знак и название вместе`, emoji: `◈`, id: `combo`, label: `Комбо` },
  { description: `Только знак или монограмма`, emoji: `⬡`, id: `sign`, label: `Знак` },
  { description: `Главный акцент на названии`, emoji: `Aa`, id: `wordmark`, label: `Текстовый` },
];

const logoCanvas = (data: LogoData, selectedId?: string): { assets: StudioAsset[]; blocks: StudioBlock[] } => {
  const generated = generateLogoConcepts({
    direction: data.direction,
    name: data.name,
    paletteId: data.paletteId,
    prompt: data.prompt,
  });

  const assets = markSelectedAssets(generated, selectedId);

  return {
    assets,
    blocks: [
      heading(`Логотип «${data.name}»`, `Направления для бренда — меняйте палитру и тип знака`),
      paletteChoices(PALETTES, `logo:palette`, data.paletteId),
      {
        action: `logo:direction`,
        id: uid(`logo-direction`),
        options: LOGO_DIRECTIONS,
        prompt: `Тип логотипа`,
        type: `choice`,
        value: data.direction,
      },
      {
        action: `logo:select`,
        hint: `Выберите концепт, затем откройте экспорт`,
        id: uid(`logo-gallery`),
        items: assets,
        type: `gallery`,
      },
      {
        id: uid(`logo-spec`),
        items: [
          { label: `Формат`, value: `SVG + PNG / JPG / WebP` },
          { label: `Версии`, value: `Основная, светлая, на прозрачном фоне` },
          { label: `Носители`, value: `Аватар, сайт, карточка, вывеска` },
          { label: `Экспорт`, value: `Любой размер до 4096 px` },
        ],
        title: `Что в результате`,
        type: `spec`,
      },
      note(
        `Векторный SVG подходит для печати и масштабирования без потери качества. Текст в логотипе можно заменить, начав новую задачу с другим названием.`,
        `info`,
      ),
    ],
  };
};

const logoResult = (data: LogoData, selectedId?: string): ScenarioResult => {
  const { assets, blocks } = logoCanvas(data, selectedId);
  const selected = assets.find(asset => asset.selected)?.id ?? selectedId;

  return {
    blocks,
    data,
    memories: [
      {
        category: `design`,
        key: `logo-palette`,
        label: `Палитра для логотипов`,
        value: PALETTES.find(item => item.id === data.paletteId)?.name ?? data.paletteId,
      },
    ],
    selected: {
      ...(selected === undefined ? {} : { concept: selected }),
      direction: data.direction,
      palette: data.paletteId,
    },
    suggestions: [`Логотип для кофейни «Тёплый угол»`, `Сделай логотип в более минималистичном стиле`],
    title: `Логотип «${data.name}»`,
  };
};

export const runLogo = (prompt: string): ScenarioResult => {
  const name = extractBrandName(prompt);
  const lower = words(prompt);

  const direction = /(только текст|wordmark|текстов)/u.test(lower)
    ? `wordmark`
    : /(только знак|монограм{2}|иконк)/u.test(lower)
      ? `sign`
      : `combo`;

  return logoResult({ direction, name, paletteId: paletteFromPrompt(prompt), prompt });
};

export const updateLogo = (
  current: LogoData,
  action: string,
  value: string,
  selectedId?: string,
): ScenarioResult | undefined => {
  if (action === `logo:palette`) {
    return logoResult({ ...current, paletteId: value }, selectedId);
  }
  if (action === `logo:direction`) {
    return logoResult({ ...current, direction: value }, selectedId);
  }
  if (action === `logo:select`) {
    return logoResult(current, value);
  }

  return undefined;
};

// ---------- Analytics ----------

export type AnalyticsData = {
  caveats: string[];
  chartKind: StudioChartKind;
  dimension: string;
  insights: string[];
  isSample: boolean;
  metric: string;
  sourceLabel: string;
  summary: string;
  table: StudioTableSpec;
  title: string;
};

const metricUnit = (metric: string) => {
  if (/(%|дол|доля|конверс)/iu.test(metric)) {
    return `%`;
  }
  if (/(₽|руб|выручк|бюджет|стоимост|цена|затрат)/iu.test(metric)) {
    return `₽`;
  }

  return ``;
};

export const analyticsCanvas = (data: AnalyticsData): StudioBlock[] => {
  const built = buildChartData(data.table, data.dimension, data.metric);
  const { dimensions } = built;
  const { metrics } = built;

  const chart = {
    ...built.chart,
    color: data.chartKind === `bar` ? `#6366f1` : `#0ea5e9`,
    kind: data.chartKind,
    unit: built.chart.unit ?? metricUnit(data.metric),
  };

  const blocks: StudioBlock[] = [
    {
      badge: data.isSample ? `Демо-данные` : data.sourceLabel,
      caveats: data.caveats,
      chart,
      id: uid(`report`),
      insights: data.insights,
      summary: data.summary,
      table: built.table,
      title: data.title,
      type: `report`,
    },
    {
      action: `analytics:chart`,
      id: uid(`analytics-chart`),
      options: [
        { emoji: `📊`, id: `bar`, label: `Столбцы` },
        { emoji: `📈`, id: `line`, label: `Линия` },
        { emoji: `🍩`, id: `donut`, label: `Кольцо` },
      ],
      prompt: `Вид графика`,
      type: `choice`,
      value: data.chartKind,
    },
  ];

  if (metrics.length > 1) {
    blocks.push({
      action: `analytics:metric`,
      id: uid(`analytics-metric`),
      options: metrics.slice(0, 8).map(metric => ({ id: metric, label: metric })),
      prompt: `Показатель`,
      type: `choice`,
      value: data.metric,
    });
  }
  if (dimensions.length > 1) {
    blocks.push({
      action: `analytics:dimension`,
      id: uid(`analytics-dimension`),
      options: dimensions.slice(0, 8).map(dimension => ({ id: dimension, label: dimension })),
      prompt: `Разрез`,
      type: `choice`,
      value: data.dimension,
    });
  }

  blocks.push(
    {
      hint: `Данные можно скачать в CSV и открыть в таблице`,
      id: uid(`analytics-actions`),
      items: [
        { emoji: `⬇️`, id: `download-csv`, label: `Скачать CSV`, primary: true },
        { emoji: `🔄`, id: `more`, label: `Ещё раз с ИИ-выводами` },
      ],
      type: `actions`,
    },
    note(
      data.isSample
        ? `Это демонстрационный набор данных, чтобы показать формат отчёта. Загрузите свой CSV — отчёт пересчитается по вашим цифрам.`
        : `Все значения и доли рассчитаны из загруженной таблицы. Проверьте пропуски и единицы измерения перед выводами.`,
      data.isSample ? `warning` : `info`,
    ),
  );

  return blocks;
};

const normalizeAnalytics = (data: AnalyticsData): AnalyticsData => {
  const raw = coerceTable(data.table);
  const metric = raw.numericColumns.includes(data.metric) ? data.metric : (raw.numericColumns[0] ?? ``);
  const dimension = raw.textColumns.includes(data.dimension) ? data.dimension : (raw.textColumns[0] ?? ``);

  return { ...data, dimension, metric };
};

const deterministicInsights = (table: StudioTableSpec, dimension: string, metric: string) => {
  const built = buildChartData(table, dimension, metric);
  const chart = { ...built.chart, unit: built.chart.unit ?? metricUnit(metric) };

  return analyticsInsights(table, chart);
};

export const updateAnalytics = (current: AnalyticsData, action: string, value: string): ScenarioResult | undefined => {
  if (action === `analytics:chart`) {
    if (value !== `bar` && value !== `line` && value !== `donut`) {
      return undefined;
    }
    const next = normalizeAnalytics({ ...current, chartKind: value });

    return analyticsResult(next);
  }
  if (action === `analytics:metric` || action === `analytics:dimension`) {
    const patch = action === `analytics:metric` ? { metric: value } : { dimension: value };
    const next = normalizeAnalytics({ ...current, ...patch });
    const insights = deterministicInsights(next.table, next.dimension, next.metric);

    return analyticsResult({ ...next, insights });
  }

  return undefined;
};

const analyticsResult = (data: AnalyticsData): ScenarioResult => ({
  blocks: analyticsCanvas(data),
  data,
  suggestions: [`Сравни с прошлым периодом`, `Покажи только главное`],
  title: data.title,
});

const summarizeAnalytics = async (runtime: ScenarioRuntime, prompt: string, data: AnalyticsData) => {
  const rawTable = coerceTable(data.table);

  const fallbackSummary = data.isSample
    ? `Короткий разбор демонстрационных данных: главное — динамика и вклад категорий.`
    : `Короткий разбор загруженной таблицы: главное — динамика и вклад категорий.`;

  const fallbackInsights = deterministicInsights(data.table, data.dimension, data.metric);
  const built = buildChartData(data.table, data.dimension, data.metric);
  const previewRows = rawTable.rows.slice(0, 18);

  const context = [
    `Запрос пользователя: ${prompt}`,
    `Таблица: ${rawTable.rows.length} строк, колонки: ${rawTable.columns.join(`, `)}.`,
    `Показатель: ${data.metric}. Разрез: ${data.dimension}.`,
    `Рассчитанные значения: ${built.chart.data.map(item => `${item.label}: ${item.value}`).join(`; `)}.`,
    `Первые строки: ${JSON.stringify(previewRows)}`,
  ].join(`\n`);
  try {
    const raw = await completeText(runtime.ai, {
      system: `${studioSystemPrompt(runtime.context, `Ты аналитик данных. Пиши только выводы, которые следуют из переданных чисел. Не придумывай новые значения.`)}\nВерни только JSON: {"title":"короткий заголовок отчёта","summary":"1–2 предложения главного вывода","insights":["2–4 конкретных вывода с числами"]}.`,
      user: context,
    });

    const parsed = record(extractJson(raw));

    const insights = list(parsed[`insights`])
      .map(item => text(item).trim())
      .filter(item => item !== ``)
      .slice(0, 4);

    const title = text(parsed[`title`]).trim();
    const summary = text(parsed[`summary`]).trim();

    return {
      insights: insights.length > 0 ? insights : fallbackInsights,
      summary: summary === `` ? fallbackSummary : summary,
      title: title === `` ? `Разбор данных: ${data.metric}` : title,
    };
  } catch {
    return { insights: fallbackInsights, summary: fallbackSummary, title: `Разбор данных: ${data.metric}` };
  }
};

export const runAnalyticsTable = async (
  runtime: ScenarioRuntime,
  prompt: string,
  table: StudioTableSpec,
  sourceLabel: string,
  isSample: boolean,
): Promise<ScenarioResult> => {
  const raw = coerceTable(table);
  if (raw.numericColumns.length === 0) {
    return {
      blocks: [
        heading(`В таблице не нашлось числовых колонок`, `Проверьте файл: нужна хотя бы одна колонка с числами.`),
        {
          id: uid(`upload-fix`),
          items: [{ emoji: `📎`, id: `upload`, label: `Загрузить другой файл`, primary: true }],
          type: `actions`,
        },
      ],
      data: {},
      suggestions: [`Пример с продажами`, `Как должен выглядеть CSV`],
      title: `Данные и отчёт`,
    };
  }
  const dimension = raw.textColumns[0] ?? ``;
  const metric = raw.numericColumns[0] ?? ``;

  const base: AnalyticsData = {
    caveats: [
      `Значения пересчитаны из исходной таблицы; пустые и нечисловые ячейки не учитывались.`,
      ...(isSample ? [`Это демонстрационные данные.`] : []),
    ],
    chartKind: `bar`,
    dimension,
    insights: deterministicInsights(table, dimension, metric),
    isSample,
    metric,
    sourceLabel,
    summary: `Главное — как распределён показатель «${metric}».`,
    table,
    title: `Разбор данных: ${metric}`,
  };

  const narrative = await summarizeAnalytics(runtime, prompt, base);

  return analyticsResult({ ...base, ...narrative });
};

export const analyticsPromptCanvas = (prompt: string): ScenarioResult => {
  const lower = words(prompt);
  const likelyBudget = /(бюджет|расход|затрат|доход)/u.test(lower);
  const likelyTime = /(врем|приложен|экран|активност)/u.test(lower);

  return {
    blocks: [
      heading(`Данные и отчёт`, `Загрузите CSV или посмотрите, как выглядит интерактивный отчёт на примере`),
      {
        accept: `data`,
        action: `analytics:upload`,
        description: `CSV, TSV или текстовый файл с таблицей. Первая строка — названия колонок.`,
        id: uid(`analytics-upload`),
        title: `Загрузить таблицу`,
        type: `upload`,
      },
      {
        action: `analytics:sample`,
        hint: `Отчёт можно переключать по разрезам и типам графика`,
        id: uid(`analytics-samples`),
        options: [
          { description: `12 месяцев, продажи и заказы`, emoji: `📈`, id: `sales`, label: `Продажи по месяцам` },
          { description: `Где пользователи проводят время`, emoji: `⏱️`, id: `time`, label: `Время в приложениях` },
          { description: `Расходы по категориям`, emoji: `💳`, id: `budget`, label: `Бюджет` },
        ],
        prompt: `Или пример`,
        type: `choice`,
      },
      note(
        `Файл обрабатывается в браузере: расчёты и графики строятся по вашим числам, без пересылки таблицы в генеративную модель. В модель уходит только краткая сводка для текстовых выводов.`,
        `info`,
      ),
    ],
    data: { preferredSample: likelyBudget ? `budget` : likelyTime ? `time` : `sales` },
    suggestions: [`Загрузи CSV с продажами`, `Построй отчёт по бюджету`],
    title: `Данные и отчёт`,
  };
};

export const analyticsCsv = (data: AnalyticsData) => {
  const built = buildChartData(data.table, data.dimension, data.metric);

  return tableToCsv(built.table);
};

export const analyticsSample = (id: string): undefined | { isSample: true; label: string; table: StudioTableSpec } => {
  if (id !== `sales` && id !== `time` && id !== `budget`) {
    return undefined;
  }
  const sample = SAMPLE_TABLES[id];

  return { isSample: true, label: sample.label, table: sample.table };
};

export const analyticsFromText = (textInput: string) => {
  const table = parseDelimited(textInput);

  return table.columns.length >= 2 && table.rows.length > 0 ? table : undefined;
};

// ---------- Interior ----------

export type InteriorData = {
  imageUrl?: string;
  paletteId: string;
  prompt: string;
  resultPrompt?: string;
  resultUrl?: string;
  styleId: string;
};

const interiorStyle = (prompt: string) => {
  const lower = words(prompt);
  if (/(япон|джапанди|ваби)/u.test(lower)) {
    return `japandi`;
  }
  if (/(лофт|кирпич|индастриал)/u.test(lower)) {
    return `loft`;
  }
  if (/(минимал|лаконич|бел[оы]й)/u.test(lower)) {
    return `minimal`;
  }
  if (/(клас{2}ик|неоклас{2}|мрамор|золот)/u.test(lower)) {
    return `classic`;
  }
  if (/(эко|природ|дерев|растен)/u.test(lower)) {
    return `eco`;
  }

  return `scandi`;
};

export const interiorCanvas = (data: InteriorData): StudioBlock[] => {
  const style = INTERIOR_STYLES.find(item => item.id === data.styleId) ?? INTERIOR_STYLES[0];
  const palette = PALETTES.find(item => item.id === data.paletteId) ?? PALETTES[0];

  const blocks: StudioBlock[] = [
    heading(
      data.imageUrl === undefined ? `Интерьер` : `Интерьер · ${style?.label ?? `Стиль`}`,
      data.imageUrl === undefined
        ? `Загрузите фото комнаты — остальное соберём вместе`
        : data.resultUrl === undefined
          ? `Сначала направление и палитра, дорогая визуализация — по кнопке`
          : `Готово: сравните «до» и «после», затем выберите формат экспорта`,
    ),
  ];

  if (data.imageUrl === undefined) {
    blocks.push(
      {
        accept: `image`,
        action: `interior:upload`,
        description: `JPG, PNG или WebP. Лучше всего — фото комнаты целиком при дневном свете.`,
        id: uid(`interior-upload`),
        title: `Фото помещения`,
        type: `upload`,
      },
      note(
        `Можно сразу описать задачу словами: «гостиная в скандинавском стиле, светлее, оставить диван». Фото нужно для визуализации.`,
        `info`,
      ),
    );
  } else {
    blocks.push({
      id: uid(`interior-before`),
      items: [
        {
          height: 1024,
          id: `interior-before`,
          kind: `image`,
          label: `Исходное фото`,
          meta: [`Оригинал сохранён`],
          src: data.imageUrl,
          width: 1024,
        },
      ],
      type: `gallery`,
    });
  }

  blocks.push(
    {
      action: `interior:style`,
      hint: `Стиль можно сменить до генерации`,
      id: uid(`interior-style`),
      options: INTERIOR_STYLES.map(item => ({
        description: item.materials.slice(0, 3).join(`, `),
        emoji: item.emoji,
        id: item.id,
        label: item.label,
        swatches: item.palette.map(color => color.hex),
      })),
      prompt: `Стиль`,
      type: `choice`,
      value: data.styleId,
    },
    paletteChoices(PALETTES, `interior:palette`, data.paletteId),
    {
      id: uid(`interior-spec`),
      items:
        style === undefined
          ? []
          : [
              { label: `Стиль`, value: style.label },
              { label: `Палитра`, value: palette?.name ?? `—` },
              { label: `Материалы`, value: style.materials.join(`, `) },
              { label: `Что сохраняем`, value: `Планировку, окна, двери, ракурс` },
            ],
      title: `Концепт-борд`,
      type: `spec`,
    },
  );

  if (data.resultUrl === undefined) {
    blocks.push({
      hint:
        data.imageUrl === undefined ? `Кнопка появится после загрузки фото` : `Генерация запускается только по нажатию`,
      id: uid(`interior-actions`),
      items: [
        {
          disabled: data.imageUrl === undefined,
          emoji: `✨`,
          id: `generate`,
          label: `Переделать интерьер`,
          primary: true,
        },
      ],
      type: `actions`,
    });
  } else {
    blocks.push(
      {
        after: {
          description: `Переделка по концепту · ${style?.label ?? ``}`,
          height: 1024,
          id: `interior-after`,
          kind: `image`,
          label: `После`,
          meta: [`Готово к экспорту`, `PNG · JPG · WebP`],
          prompt: data.resultPrompt,
          src: data.resultUrl,
          width: 1024,
        },
        before: {
          description: `Исходное фото`,
          height: 1024,
          id: `interior-before-compare`,
          kind: `image`,
          label: `До`,
          src: data.imageUrl ?? ``,
          width: 1024,
        },
        id: uid(`interior-compare`),
        type: `compare`,
      },
      {
        hint: `Нажмите «После» или откройте экспорт, чтобы скачать результат в нужном формате и размере`,
        id: uid(`interior-actions`),
        items: [
          { emoji: `✨`, id: `regenerate`, label: `Ещё вариант`, primary: true },
          { emoji: `⬇️`, id: `export`, label: `Скачать результат` },
        ],
        type: `actions`,
      },
    );
  }

  return blocks;
};

export const interiorResult = (data: InteriorData, memories?: StudioMemorySuggestion[]): ScenarioResult => ({
  blocks: interiorCanvas(data),
  data,
  ...(memories === undefined ? {} : { memories }),
  selected: { palette: data.paletteId, style: data.styleId },
  suggestions: [`Добавь больше света`, `Сделай в стиле джапанди`, `Сохрани этот стиль в предпочтениях`],
  title: `Интерьер · ${INTERIOR_STYLES.find(item => item.id === data.styleId)?.label ?? `Стиль`}`,
});

export const runInterior = (prompt: string, imageUrl?: string): ScenarioResult => {
  const data: InteriorData = {
    ...(imageUrl === undefined ? {} : { imageUrl }),
    paletteId: paletteFromPrompt(prompt),
    prompt,
    styleId: interiorStyle(prompt),
  };

  return interiorResult(data);
};

export const updateInterior = (current: InteriorData, action: string, value: string): ScenarioResult | undefined => {
  if (action === `interior:style`) {
    return interiorResult({ ...current, styleId: value });
  }
  if (action === `interior:palette`) {
    return interiorResult({ ...current, paletteId: value });
  }

  return undefined;
};

export const interiorStylePrompt = (data: InteriorData) => {
  const style = INTERIOR_STYLES.find(item => item.id === data.styleId) ?? INTERIOR_STYLES[0];
  const palette = PALETTES.find(item => item.id === data.paletteId) ?? PALETTES[0];

  return [
    `Redesign this room as a photorealistic interior photo in the ${style?.label ?? `Scandinavian`} style (${style?.prompt ?? ``}).`,
    `Color palette: ${palette?.colors.join(`, `) ?? ``} (${palette?.name ?? ``}).`,
    `Keep the room architecture, walls, windows, doors, ceiling, floor plane, camera angle and perspective unchanged.`,
    `Update furniture, lighting, textiles, decor and materials to match the style while keeping the layout believable and practical.`,
    `Preserve the original photo's framing and proportions. No people, no text, no watermarks, no collage, no split screen.`,
    `User brief: ${data.prompt}`,
  ].join(` `);
};

export const generateInteriorVariation = async (
  runtime: ScenarioRuntime,
  current: InteriorData,
): Promise<ScenarioResult> => {
  if (current.imageUrl === undefined) {
    throw new Error(`Сначала загрузите фото помещения`);
  }
  const prompt = interiorStylePrompt(current);
  const editFile = await fileFromImageUrl(current.imageUrl);
  const generated = await generateImageDataUrl(runtime.ai, prompt, { editFile });
  const url = await runtime.persistImage(generated.dataUrl, prompt);
  const next: InteriorData = { ...current, resultPrompt: prompt, resultUrl: url };

  return interiorResult(next, [
    {
      category: `design`,
      key: `interior-style`,
      label: `Стиль интерьера`,
      value: INTERIOR_STYLES.find(item => item.id === current.styleId)?.label ?? current.styleId,
    },
  ]);
};
