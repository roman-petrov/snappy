/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-misused-spread, @typescript-eslint/prefer-destructuring, @typescript-eslint/strict-boolean-expressions, functional/prefer-tacit, init-declarations, no-bitwise, no-continue, no-useless-assignment, no-useless-escape, prefer-destructuring, prefer-named-capture-group, regexp/no-obscure-range, regexp/no-super-linear-move, regexp/prefer-named-capture-group, unicorn/filename-case, unicorn/prefer-code-point, unicorn/prefer-includes-over-repeated-comparisons, unicorn/prefer-iterator-concat */
/* eslint-disable @typescript-eslint/no-magic-numbers */

/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
import type { StudioAsset, StudioColor } from "./types";

export type StudioPalette = { colors: string[]; dark?: boolean; id: string; name: string };

export const STUDIO_FONT = `Inter, 'Segoe UI', Arial, sans-serif`;

const FONT_SERIF = `Georgia, 'Times New Roman', serif`;
const AURORA: StudioPalette = { colors: [`#2563EB`, `#7C3AED`, `#22D3EE`, `#0B132B`], id: `aurora`, name: `Аврора` };
const OCEAN: StudioPalette = { colors: [`#0E7490`, `#0369A1`, `#38BDF8`, `#082F49`], id: `ocean`, name: `Океан` };
const EMBER: StudioPalette = { colors: [`#DC2626`, `#EA580C`, `#FACC15`, `#3B0A12`], id: `ember`, name: `Пламя` };
const FOREST: StudioPalette = { colors: [`#166534`, `#15803D`, `#A3E635`, `#0F2918`], id: `forest`, name: `Лес` };
const MONO: StudioPalette = { colors: [`#111827`, `#6B7280`, `#E5E7EB`, `#FFFFFF`], id: `mono`, name: `Монохром` };
const CANDY: StudioPalette = { colors: [`#DB2777`, `#9333EA`, `#F472B6`, `#FDF2F8`], id: `candy`, name: `Карамель` };
const SAND: StudioPalette = { colors: [`#B45309`, `#D97706`, `#FCD34D`, `#3F2A14`], id: `sand`, name: `Песок` };

const NIGHT: StudioPalette = {
  colors: [`#312E81`, `#4338CA`, `#22D3EE`, `#0B1020`],
  dark: true,
  id: `night`,
  name: `Ночь`,
};

export const PALETTES: readonly StudioPalette[] = [AURORA, OCEAN, EMBER, FOREST, MONO, CANDY, SAND, NIGHT];

export type GreetingPalette = {
  accent: string;
  from: string;
  id: string;
  ink: string;
  name: string;
  soft: string;
  to: string;
};

const GREETING_WARM: GreetingPalette = {
  accent: `#E85D3F`,
  from: `#FFF3E8`,
  id: `warm`,
  ink: `#3B2318`,
  name: `Тёплый`,
  soft: `#FFE2CC`,
  to: `#FFD5BD`,
};

export const GREETING_PALETTES: readonly GreetingPalette[] = [
  GREETING_WARM,
  { accent: `#0F8A6C`, from: `#EDF9F4`, id: `fresh`, ink: `#12352C`, name: `Свежий`, soft: `#D5F2E7`, to: `#BCE8D9` },
  {
    accent: `#B08D57`,
    from: `#F7F2EA`,
    id: `elegant`,
    ink: `#2C2620`,
    name: `Элегантный`,
    soft: `#FFFDF9`,
    to: `#E6DAC7`,
  },
  {
    accent: `#FBBF24`,
    from: `#1B1F3B`,
    id: `contrast`,
    ink: `#F8FAFC`,
    name: `Контрастный`,
    soft: `#FFFFFF`,
    to: `#312E81`,
  },
  { accent: `#8B5CF6`, from: `#F5ECFF`, id: `dream`, ink: `#2E1E5B`, name: `Мечта`, soft: `#E9DDFF`, to: `#D7E8FF` },
];

export type GreetingTemplate = { id: string; label: string };

const TEMPLATE_ELEGANT: GreetingTemplate = { id: `elegant`, label: `Элегантный` };

export const GREETING_TEMPLATES: readonly GreetingTemplate[] = [
  TEMPLATE_ELEGANT,
  { id: `warm`, label: `Тёплый` },
  { id: `bold`, label: `Яркий` },
  { id: `minimal`, label: `Минимализм` },
];

export type InteriorStyle = {
  emoji: string;
  id: string;
  label: string;
  materials: string[];
  palette: StudioColor[];
  prompt: string;
};

const KEEP_GEOMETRY = `preserve the original room geometry and furniture arrangement`;

export const INTERIOR_STYLES: readonly InteriorStyle[] = [
  {
    emoji: `🪵`,
    id: `scandi`,
    label: `Сканди`,
    materials: [`Светлый дуб`, `Лён`, `Шерсть`, `Матовая керамика`],
    palette: [
      { hex: `#D9B99B`, name: `Светлый дуб` },
      { hex: `#F4F1EA`, name: `Молочный` },
      { hex: `#9CAF9A`, name: `Шалфей` },
      { hex: `#3F4245`, name: `Графит` },
    ],
    prompt: `Scandinavian interior styling, pale oak and whitewashed wood, soft natural linen, muted sage and cream palette, airy diffused daylight, cozy hygge details, photorealistic interior photography, ${KEEP_GEOMETRY}`,
  },
  {
    emoji: `🎋`,
    id: `japandi`,
    label: `Джапанди`,
    materials: [`Тёплый орех`, `Букле`, `Бамбук`, `Камень`],
    palette: [
      { hex: `#8B5E3C`, name: `Тёплый орех` },
      { hex: `#E8DFD1`, name: `Лён` },
      { hex: `#6B7F5A`, name: `Мох` },
      { hex: `#2E2A26`, name: `Уголь` },
    ],
    prompt: `Japandi interior styling, warm walnut and pale oak, linen and soft boucle textures, calm neutral palette with moss accents, shoji-inspired paper light, wabi-sabi simplicity, photorealistic interior photography, ${KEEP_GEOMETRY}`,
  },
  {
    emoji: `🧱`,
    id: `loft`,
    label: `Лофт`,
    materials: [`Кирпич`, `Бетон`, `Коньячная кожа`, `Чёрная сталь`],
    palette: [
      { hex: `#A5543F`, name: `Кирпич` },
      { hex: `#9A9A96`, name: `Бетон` },
      { hex: `#8A4B2A`, name: `Коньячная кожа` },
      { hex: `#22252A`, name: `Чёрная сталь` },
    ],
    prompt: `Industrial loft interior styling, exposed brick and raw concrete textures, black steel accents, cognac leather, aged wood, warm Edison bulb lighting, confident urban character, photorealistic interior photography, ${KEEP_GEOMETRY}`,
  },
  {
    emoji: `⬜`,
    id: `minimal`,
    label: `Минимализм`,
    materials: [`Матовая краска`, `Микроцемент`, `Стекло`, `Дерево`],
    palette: [
      { hex: `#F2EFE9`, name: `Тёплый белый` },
      { hex: `#D8C9B6`, name: `Песочный` },
      { hex: `#8D8378`, name: `Тауп` },
      { hex: `#262524`, name: `Мягкий чёрный` },
    ],
    prompt: `Minimalist interior styling, seamless matte surfaces, warm monochrome neutrals, hidden storage, precise linear forms, soft even lighting, calm uncluttered atmosphere, photorealistic interior photography, ${KEEP_GEOMETRY}`,
  },
  {
    emoji: `🕯️`,
    id: `classic`,
    label: `Тёплая классика`,
    materials: [`Орех`, `Латунь`, `Бархат`, `Лепнина`],
    palette: [
      { hex: `#6E472B`, name: `Орех` },
      { hex: `#EFE3D0`, name: `Кремовый` },
      { hex: `#C6A15B`, name: `Латунь` },
      { hex: `#B9783F`, name: `Карамель` },
    ],
    prompt: `Warm classic interior styling, rich walnut and brass details, softly draped textiles, elegant moldings and paneling accents, cream and caramel palette, layered warm lighting, timeless sophistication, photorealistic interior photography, ${KEEP_GEOMETRY}`,
  },
  {
    emoji: `🌿`,
    id: `eco`,
    label: `Эко`,
    materials: [`Ротанг`, `Терракота`, `Джут`, `Органический хлопок`],
    palette: [
      { hex: `#C8A26B`, name: `Ротанг` },
      { hex: `#B96A4B`, name: `Терракота` },
      { hex: `#75834F`, name: `Оливка` },
      { hex: `#EDE6D8`, name: `Кремовый лён` },
    ],
    prompt: `Eco interior styling, natural rattan and reclaimed wood, jute and organic cotton, clay and terracotta tones, living greenery, abundant natural light, artisanal sustainable decor, photorealistic interior photography, ${KEEP_GEOMETRY}`,
  },
];

const escapeXml = (value: string): string =>
  value
    .replaceAll(`&`, `&amp;`)
    .replaceAll(`<`, `&lt;`)
    .replaceAll(`>`, `&gt;`)
    .replaceAll(`"`, `&quot;`)
    .replaceAll(`'`, `&apos;`);

export const svgDataUrl = (svg: string): string => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const hashString = (value: string): string => {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) + hash + value.charCodeAt(index)) >>> 0;
  }

  return hash.toString(36);
};

const normalizeText = (value: string): string => value.replaceAll(/\s+/gu, ` `).trim();
const paletteById = (paletteId: string): StudioPalette => PALETTES.find(item => item.id === paletteId) ?? AURORA;

const greetingPaletteById = (paletteId: string | undefined): GreetingPalette =>
  GREETING_PALETTES.find(item => item.id === paletteId) ?? GREETING_WARM;

const greetingTemplateById = (templateId: string | undefined): GreetingTemplate =>
  GREETING_TEMPLATES.find(item => item.id === templateId) ?? TEMPLATE_ELEGANT;

type Rgb = [number, number, number];

const FALLBACK_RGB: Rgb = [37, 99, 235];

const parseHexColor = (hex: string): Rgb => {
  const clean = hex.trim().replace(/^#/u, ``);

  const expanded =
    clean.length === 3
      ? clean
          .split(``)
          .map(character => `${character}${character}`)
          .join(``)
      : clean;
  if (!/^[0-9a-f]{6}$/iu.test(expanded)) {
    return FALLBACK_RGB;
  }
  const value = Number.parseInt(expanded, 16);

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const toHexColor = ([red, green, blue]: Rgb): string => {
  const channel = (value: number) =>
    Math.max(0, Math.min(255, Math.round(value)))
      .toString(16)
      .padStart(2, `0`);

  return `#${channel(red)}${channel(green)}${channel(blue)}`.toUpperCase();
};

const mixColors = (from: string, to: string, amount: number): string => {
  const start = parseHexColor(from);
  const end = parseHexColor(to);
  const weight = Math.max(0, Math.min(1, amount));

  return toHexColor([
    start[0] + (end[0] - start[0]) * weight,
    start[1] + (end[1] - start[1]) * weight,
    start[2] + (end[2] - start[2]) * weight,
  ]);
};

const channelLuminance = (channel: number): number => {
  const normalized = channel / 255;

  return normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
};

const luminance = (hex: string): number => {
  const [red, green, blue] = parseHexColor(hex);

  return 0.2126 * channelLuminance(red) + 0.7152 * channelLuminance(green) + 0.0722 * channelLuminance(blue);
};

const contrastRatio = (first: string, second: string): number => {
  const firstLuminance = luminance(first);
  const secondLuminance = luminance(second);
  const lighter = Math.max(firstLuminance, secondLuminance);
  const darker = Math.min(firstLuminance, secondLuminance);

  return (lighter + 0.05) / (darker + 0.05);
};

const contrastText = (background: string): string => {
  const white = `#FFFFFF`;
  const dark = `#101828`;

  return contrastRatio(background, white) >= contrastRatio(background, dark) ? white : dark;
};

const readableColor = (background: string, preferred: string, fallback: string): string =>
  contrastRatio(background, preferred) >= 3 ? preferred : fallback;

type ResolvedPalette = { accent: string; ink: string; primary: string; secondary: string };

const resolvePalette = (palette: StudioPalette): ResolvedPalette => {
  const [primary = `#2563EB`, secondary = `#7C3AED`, accent = `#22D3EE`, ink = `#0B132B`] = palette.colors;

  return { accent, ink, primary, secondary };
};

type IconMotif = { description: string; id: string; keywords: readonly string[]; label: string };

const ICON_MOTIFS: readonly IconMotif[] = [
  {
    description: `Лист блокнота с загнутым уголком и строками текста.`,
    id: `note`,
    keywords: [
      `заметк`,
      `заметок`,
      `запис`,
      `блокнот`,
      `note`,
      `memo`,
      `список`,
      `задач`,
      `дневник`,
      `планер`,
      `todo`,
      `to-do`,
    ],
    label: `Заметки`,
  },
  {
    description: `Чашка кофе с паром и блюдцем.`,
    id: `coffee`,
    keywords: [`кофе`, `кофей`, `кафе`, `coffee`, `cup`, `латте`, `капучино`, `бариста`, `чай`, `напит`, `drink`],
    label: `Кофе`,
  },
  {
    description: `Две ноты на общей перекладине.`,
    id: `music`,
    keywords: [
      `музык`,
      `песн`,
      `подкаст`,
      `аудио`,
      `плеер`,
      `радио`,
      `music`,
      `song`,
      `podcast`,
      `audio`,
      `мелоди`,
      `ноты`,
    ],
    label: `Музыка`,
  },
  {
    description: `Лист с прожилками — природный и экологичный образ.`,
    id: `leaf`,
    keywords: [
      `лист`,
      `эко`,
      `eco`,
      `leaf`,
      `green`,
      `природ`,
      `растен`,
      `ботаник`,
      `цвет`,
      `сад`,
      `органик`,
      `organic`,
      `био`,
      `plant`,
      `garden`,
    ],
    label: `Эко`,
  },
  {
    description: `Домик с крышей и дверью.`,
    id: `home`,
    keywords: [
      `дом`,
      `домашн`,
      `квартир`,
      `интерьер`,
      `home`,
      `house`,
      `жиль`,
      `недвижим`,
      `крыш`,
      `отель`,
      `hotel`,
      `уют`,
    ],
    label: `Дом`,
  },
  {
    description: `Подарочная коробка с бантом.`,
    id: `gift`,
    keywords: [`подар`, `gift`, `present`, `праздн`, `сюрприз`, `коробк`, `юбил`, `рожден`],
    label: `Подарок`,
  },
  {
    description: `Фотоаппарат с объективом и вспышкой.`,
    id: `photo`,
    keywords: [`фото`, `photo`, `камер`, `снимок`, `снимк`, `галере`, `picture`, `image`, `видеограф`, `портрет`],
    label: `Фото`,
  },
  {
    description: `Глубокое блюдо с паром.`,
    id: `food`,
    keywords: [
      `еда`,
      `еду`,
      `едой`,
      `food`,
      `ресторан`,
      `пицц`,
      `бургер`,
      `кухн`,
      `пекарн`,
      `выпечк`,
      `меню`,
      `повар`,
      `chef`,
      `суши`,
      `десерт`,
      `торт`,
      `рецепт`,
      `завтрак`,
      `обед`,
      `ужин`,
    ],
    label: `Еда`,
  },
  {
    description: `Раскрытая книга со строками на страницах.`,
    id: `book`,
    keywords: [`книг`, `book`, `чтени`, `библиотек`, `образов`, `курс`, `обучен`, `школ`, `учебник`, `истори`, `сказк`],
    label: `Книга`,
  },
  {
    description: `Гантель — движение и сила.`,
    id: `sport`,
    keywords: [
      `спорт`,
      `sport`,
      `фитнес`,
      `fitness`,
      `gym`,
      `зал`,
      `трениров`,
      `йог`,
      `бег`,
      `велос`,
      `плаван`,
      `здоров`,
    ],
    label: `Спорт`,
  },
  {
    description: `Кошелёк с отделением для карты.`,
    id: `finance`,
    keywords: [
      `финанс`,
      `finance`,
      `банк`,
      `bank`,
      `деньг`,
      `money`,
      `бюджет`,
      `кредит`,
      `инвестиц`,
      `бухгалт`,
      `налог`,
      `кошел`,
      `эконом`,
      `выручк`,
    ],
    label: `Финансы`,
  },
  {
    description: `Облачко сообщения с тремя точками.`,
    id: `chat`,
    keywords: [
      `чат`,
      `chat`,
      `сообщен`,
      `диалог`,
      `мессенджер`,
      `общен`,
      `поддержк`,
      `support`,
      `отзыв`,
      `коммент`,
      `коммуникац`,
    ],
    label: `Чат`,
  },
  {
    description: `Лампочка с лучами света.`,
    id: `idea`,
    keywords: [`иде`, `idea`, `стартап`, `startup`, `лампочк`, `свет`, `brainstorm`, `креатив`, `инновац`, `совет`],
    label: `Идея`,
  },
  {
    description: `Отпечаток лапы — забота о животных.`,
    id: `pet`,
    keywords: [`питом`, `pet`, `животн`, `собак`, `кошк`, `кот`, `dog`, `cat`, `ветеринар`, `зоо`, `грум`],
    label: `Питомец`,
  },
  {
    description: `Чемодан с ручкой.`,
    id: `travel`,
    keywords: [
      `путешеств`,
      `поездк`,
      `туризм`,
      `тур`,
      `travel`,
      `trip`,
      `рейс`,
      `самолет`,
      `авиа`,
      `билет`,
      `вокзал`,
      `круиз`,
      `чемодан`,
      `маршрут`,
      `flight`,
      `journey`,
    ],
    label: `Путешествия`,
  },
  {
    description: `Угловые скобки и косая черта.`,
    id: `code`,
    keywords: [
      `код`,
      `code`,
      `разработ`,
      `программ`,
      `софт`,
      `software`,
      `dev`,
      `технолог`,
      `сайт`,
      `веб`,
      `web`,
      `digital`,
      `api`,
      `терминал`,
      `разметк`,
    ],
    label: `Код`,
  },
];

const FALLBACK_MOTIF: IconMotif = {
  description: `Абстрактный знак с первой буквой запроса.`,
  id: `fallback`,
  keywords: [],
  label: `Монограмма`,
};

const normalizeKeywordText = (value: string): string => value.toLocaleLowerCase(`ru-RU`).replaceAll(`ё`, `е`);

const detectIconMotif = (prompt: string): { letter: string; motif: IconMotif } => {
  const normalized = normalizeKeywordText(prompt);
  let bestIndex = Number.POSITIVE_INFINITY;
  let bestMotif: IconMotif | undefined;
  for (const motif of ICON_MOTIFS) {
    for (const keyword of motif.keywords) {
      const escaped = keyword.replaceAll(/[$()*+.?[\\\]^{|}]/gu, String.raw`\$&`);
      const match = new RegExp(`(?:^|[^0-9a-zа-я])${escaped}`, `u`).exec(normalized);
      if (match !== null && match.index < bestIndex) {
        bestIndex = match.index;
        bestMotif = motif;
      }
    }
  }
  const letterMatch = /[0-9A-Za-zЁА-Яа-яё]/u.exec(prompt);
  const letter = (letterMatch?.[0] ?? `S`).toLocaleUpperCase(`ru-RU`);

  return { letter, motif: bestMotif ?? FALLBACK_MOTIF };
};

const glyphBody = (motifId: string, color: string): string => {
  switch (motifId) {
    case `book`: {
      return `<path d="M256 184c-42-32-102-36-146-24v196c44-12 104-8 146 24 42-32 102-36 146-24V160c-44-12-104-8-146 24z"/><path d="M256 184v196"/><path d="M160 220c26-4 46-2 66 8M160 268c26-4 46-2 66 8M286 228c20-10 40-12 66-8M286 276c20-10 40-12 66-8"/>`;
    }
    case `chat`: {
      return `<path d="M144 140h224a44 44 0 0 1 44 44v112a44 44 0 0 1-44 44H252l-72 64v-64h-36a44 44 0 0 1-44-44V184a44 44 0 0 1 44-44z"/><circle cx="190" cy="240" r="14" fill="${color}" stroke="none"/><circle cx="256" cy="240" r="14" fill="${color}" stroke="none"/><circle cx="322" cy="240" r="14" fill="${color}" stroke="none"/>`;
    }
    case `code`: {
      return `<path d="M188 172l-92 84 92 84"/><path d="M324 172l92 84-92 84"/><path d="M286 132l-60 248"/>`;
    }
    case `coffee`: {
      return `<path d="M138 216h184v84a72 72 0 0 1-72 72h-40a72 72 0 0 1-72-72z"/><path d="M322 240h16a44 44 0 0 1 0 88h-20"/><path d="M120 404h244"/><path d="M196 172c-14-16 14-28 0-44M262 172c-14-16 14-28 0-44"/>`;
    }
    case `finance`: {
      return `<rect x="112" y="160" width="288" height="208" rx="44"/><path d="M112 216h288"/><path d="M316 256h84v72h-84a36 36 0 0 1 0-72z"/><circle cx="352" cy="292" r="12" fill="${color}" stroke="none"/>`;
    }
    case `food`: {
      return `<path d="M116 236h280a140 140 0 0 1-280 0z"/><path d="M100 236h312"/><path d="M206 396h100"/><path d="M196 180c-16-18 16-32 0-52M256 180c-16-18 16-32 0-52M316 180c-16-18 16-32 0-52"/>`;
    }
    case `gift`: {
      return `<path d="M136 228h240v148a28 28 0 0 1-28 28H164a28 28 0 0 1-28-28z"/><rect x="112" y="176" width="288" height="60" rx="16"/><path d="M256 176v228"/><path d="M256 176c-18-46-78-52-82-16-2 18 40 18 82 16zM256 176c18-46 78-52 82-16 2 18-40 18-82 16z"/>`;
    }
    case `home`: {
      return `<path d="M120 252l136-120 136 120"/><path d="M164 232v144a28 28 0 0 0 28 28h128a28 28 0 0 0 28-28V232"/><path d="M224 404V300h64v104"/>`;
    }
    case `idea`: {
      return `<path d="M256 108a104 104 0 0 0-64 188c14 11 22 26 24 44h80c2-18 10-33 24-44a104 104 0 0 0-64-188z"/><path d="M212 340h88M220 372h72M234 402h44"/><path d="M256 76V52M148 104l-22-22M364 104l22-22"/>`;
    }
    case `leaf`: {
      return `<path d="M392 116C266 122 164 190 146 300c-5 32 20 56 52 50 108-18 178-112 194-234z"/><path d="M160 352L332 180"/><path d="M208 304c8-26 10-44 8-62M260 252c8-26 10-44 8-62M208 304c26-8 44-10 62-8M260 252c26-8 44-10 62-8"/>`;
    }
    case `music`: {
      return `<ellipse cx="196" cy="352" rx="38" ry="30" transform="rotate(-18 196 352)" fill="${color}" stroke="none"/><ellipse cx="332" cy="316" rx="38" ry="30" transform="rotate(-18 332 316)" fill="${color}" stroke="none"/><path d="M228 344V160M364 308V124"/><path d="M228 160l136-36v52l-136 36z" fill="${color}" stroke="none"/>`;
    }
    case `note`: {
      return `<path d="M190 128h112l52 52v196a28 28 0 0 1-28 28H190a28 28 0 0 1-28-28V156a28 28 0 0 1 28-28z"/><path d="M302 128v52h52"/><path d="M202 230h108M202 278h108M202 326h72"/>`;
    }
    case `pet`: {
      return `<ellipse cx="256" cy="318" rx="78" ry="62" fill="${color}" stroke="none"/><circle cx="162" cy="226" r="34" fill="${color}" stroke="none"/><circle cx="224" cy="166" r="36" fill="${color}" stroke="none"/><circle cx="290" cy="166" r="36" fill="${color}" stroke="none"/><circle cx="352" cy="226" r="34" fill="${color}" stroke="none"/>`;
    }
    case `photo`: {
      return `<rect x="128" y="176" width="256" height="176" rx="36"/><path d="M204 176l18-32h68l18 32"/><circle cx="256" cy="264" r="48"/><circle cx="334" cy="214" r="10" fill="${color}" stroke="none"/>`;
    }
    case `sport`: {
      return `<path d="M184 256h144"/><rect x="132" y="196" width="48" height="120" rx="18"/><rect x="332" y="196" width="48" height="120" rx="18"/><rect x="88" y="224" width="32" height="64" rx="14"/><rect x="392" y="224" width="32" height="64" rx="14"/>`;
    }
    case `travel`: {
      return `<rect x="128" y="188" width="256" height="196" rx="40"/><path d="M204 188v-32a28 28 0 0 1 28-28h48a28 28 0 0 1 28 28v32"/><path d="M204 196v180M308 196v180"/>`;
    }
    default: {
      return ``;
    }
  }
};

const renderGlyph = (motif: IconMotif, color: string, strokeWidth: number, letter: string): string => {
  if (motif.id === `fallback`) {
    return `<g><circle cx="256" cy="256" r="118" fill="${color}" fill-opacity="0.14" stroke="${color}" stroke-width="${Math.round(strokeWidth * 0.7)}"/><text x="256" y="266" text-anchor="middle" font-family="${STUDIO_FONT}" font-size="148" font-weight="700" fill="${color}">${escapeXml(letter)}</text></g>`;
  }

  return `<g fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${glyphBody(motif.id, color)}</g>`;
};

type IconStyleId = `flat` | `layered` | `line` | `soft`;

type RenderIconArgs = {
  letter: string;
  motif: IconMotif;
  palette: StudioPalette;
  seed: number;
  styleId: IconStyleId;
  variant: number;
};

const GRADIENT_DIRECTIONS = [
  [0, 0, 1, 1],
  [1, 0, 0, 1],
  [0, 0, 0, 1],
  [0, 1, 1, 0],
] as const;

const gradientCoords = (index: number): readonly [number, number, number, number] =>
  GRADIENT_DIRECTIONS[((index % 4) + 4) % 4] ?? [0, 0, 1, 1];

const iconTileClip = `<rect x="40" y="32" width="432" height="432" rx="112"/>`;

const iconSvg = (ariaLabel: string, defs: string, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512" role="img" aria-label="${escapeXml(ariaLabel)}"><defs>${defs}</defs>${body}</svg>`;

const renderSoftIcon = ({ letter, motif, palette, seed, styleId, variant }: RenderIconArgs): string => {
  const { accent, ink, primary, secondary } = resolvePalette(palette);
  const from = mixColors(primary, accent, variant === 2 ? 0.26 : 0);
  const to = mixColors(secondary, primary, variant === 3 ? 0.3 : 0);
  const foreground = contrastText(mixColors(from, to, 0.4));
  const shadowColor = mixColors(ink, `#020617`, 0.35);
  const prefix = `ic-${motif.id}-${palette.id}-${styleId}-${variant}-${seed}`;
  const gradientId = `${prefix}-grad`;
  const shadowId = `${prefix}-shadow`;
  const clipId = `${prefix}-clip`;
  const [x1, y1, x2, y2] = gradientCoords(variant + seed);
  const rotation = seed * 18;

  const decorations =
    [
      `<circle cx="392" cy="132" r="148" fill="${accent}" opacity="0.32"/><circle cx="120" cy="408" r="126" fill="#FFFFFF" opacity="0.12"/><ellipse cx="256" cy="98" rx="156" ry="44" fill="#FFFFFF" opacity="0.14"/>`,
      `<circle cx="128" cy="128" r="132" fill="#FFFFFF" opacity="0.15"/><circle cx="410" cy="396" r="164" fill="${accent}" opacity="0.26"/><path d="M40 372C150 330 252 436 472 344V464H40z" fill="#FFFFFF" opacity="0.08"/>`,
      `<circle cx="256" cy="256" r="188" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="28"/><circle cx="126" cy="396" r="132" fill="${accent}" opacity="0.24"/><circle cx="402" cy="116" r="112" fill="${secondary}" opacity="0.45"/>`,
      `<path d="M40 308L308 40h108v92L148 472H40z" fill="#FFFFFF" opacity="0.10"/><circle cx="398" cy="118" r="118" fill="${accent}" opacity="0.28"/><circle cx="118" cy="418" r="96" fill="#FFFFFF" opacity="0.10"/>`,
    ][variant % 4] ?? ``;

  const defs = `<linearGradient id="${gradientId}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient><filter id="${shadowId}" x="-25%" y="-25%" width="150%" height="160%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="${shadowColor}" flood-opacity="0.34"/></filter><clipPath id="${clipId}">${iconTileClip}</clipPath>`;

  const body = [
    `<rect x="40" y="32" width="432" height="432" rx="112" fill="url(#${gradientId})" filter="url(#${shadowId})"/>`,
    `<g clip-path="url(#${clipId})"><g transform="rotate(${rotation} 256 256)">${decorations}</g></g>`,
    renderGlyph(motif, foreground, 20, letter),
  ].join(``);

  return iconSvg(`${motif.label} — ${palette.name}`, defs, body);
};

const renderFlatIcon = ({ letter, motif, palette, seed, styleId, variant }: RenderIconArgs): string => {
  const { accent, primary, secondary } = resolvePalette(palette);
  const foreground = contrastText(primary);
  const prefix = `ic-${motif.id}-${palette.id}-${styleId}-${variant}-${seed}`;
  const clipId = `${prefix}-clip`;
  const rotation = seed * 15;
  let clipShape = `<rect x="48" y="48" width="416" height="416" rx="96"/>`;
  let tile = `<rect x="48" y="48" width="416" height="416" rx="96" fill="${primary}"/>`;
  let shapes = ``;
  switch (variant % 4) {
    case 1: {
      clipShape = `<circle cx="256" cy="256" r="208"/>`;
      tile = `<circle cx="256" cy="256" r="208" fill="${primary}"/>`;
      shapes = `<circle cx="396" cy="388" r="150" fill="${secondary}"/><circle cx="394" cy="118" r="40" fill="${accent}"/><path d="M48 248C160 248 248 160 248 48H48z" fill="${accent}" opacity="0.92"/>`;
      break;
    }
    case 2: {
      clipShape = `<rect x="48" y="48" width="416" height="416" rx="112"/>`;
      tile = `<rect x="48" y="48" width="416" height="416" rx="112" fill="${primary}"/>`;
      shapes = `<circle cx="256" cy="486" r="150" fill="${secondary}"/><circle cx="428" cy="96" r="76" fill="${accent}"/>`;
      break;
    }
    case 3: {
      clipShape = `<rect x="48" y="48" width="416" height="416" rx="72"/>`;
      tile = `<rect x="48" y="48" width="416" height="416" rx="72" fill="${primary}"/>`;
      shapes = `<path d="M48 208V120a72 72 0 0 1 72-72h88z" fill="${accent}"/><rect x="76" y="76" width="360" height="360" rx="54" fill="none" stroke="${secondary}" stroke-width="14"/>`;
      break;
    }
    default: {
      shapes = `<circle cx="456" cy="456" r="168" fill="${secondary}"/><circle cx="392" cy="114" r="66" fill="${accent}"/><rect x="64" y="64" width="64" height="64" rx="20" fill="${accent}"/>`;
    }
  }
  const defs = `<clipPath id="${clipId}">${clipShape}</clipPath>`;

  const body = [
    tile,
    `<g clip-path="url(#${clipId})"><g transform="rotate(${rotation} 256 256)">${shapes}</g></g>`,
    renderGlyph(motif, foreground, 24, letter),
  ].join(``);

  return iconSvg(`${motif.label} — ${palette.name}`, defs, body);
};

const renderLineIcon = ({ letter, motif, palette, seed, styleId, variant }: RenderIconArgs): string => {
  const { accent, primary } = resolvePalette(palette);
  const tileFill = mixColors(`#FFFFFF`, primary, 0.1);
  const tileStroke = mixColors(`#FFFFFF`, primary, 0.26);
  const glyphColor = readableColor(tileFill, primary, contrastText(tileFill));
  const accentColor = readableColor(tileFill, accent, glyphColor);
  const prefix = `ic-${motif.id}-${palette.id}-${styleId}-${variant}-${seed}`;
  const gradientId = `${prefix}-grad`;
  const useGradient = variant % 4 === 3;
  const [x1, y1, x2, y2] = gradientCoords(1);

  const defs = useGradient
    ? `<linearGradient id="${gradientId}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="${tileFill}"/></linearGradient>`
    : ``;

  const extras =
    [
      `<circle cx="386" cy="136" r="20" fill="${accentColor}"/>`,
      `<rect x="66" y="66" width="380" height="380" rx="94" fill="none" stroke="${glyphColor}" stroke-opacity="0.24" stroke-width="4"/><circle cx="256" cy="256" r="162" fill="none" stroke="${accentColor}" stroke-opacity="0.38" stroke-width="6" stroke-dasharray="4 18" stroke-linecap="round"/>`,
      `<circle cx="256" cy="256" r="152" fill="${accentColor}" fill-opacity="0.16"/><circle cx="392" cy="128" r="14" fill="${accentColor}"/><circle cx="120" cy="384" r="10" fill="${glyphColor}" fill-opacity="0.45"/>`,
      `<rect x="194" y="394" width="124" height="12" rx="6" fill="${accentColor}"/><circle cx="152" cy="128" r="9" fill="${accentColor}"/><circle cx="360" cy="128" r="9" fill="${glyphColor}" fill-opacity="0.4"/>`,
    ][variant % 4] ?? ``;

  const tile = `<rect x="40" y="32" width="432" height="432" rx="112" fill="${useGradient ? `url(#${gradientId})` : tileFill}" stroke="${tileStroke}" stroke-width="8"/>`;
  const body = [tile, extras, renderGlyph(motif, glyphColor, 18, letter)].join(``);

  return iconSvg(`${motif.label} — ${palette.name}`, defs, body);
};

const renderLayeredIcon = ({ letter, motif, palette, seed, styleId, variant }: RenderIconArgs): string => {
  const { accent, primary, secondary } = resolvePalette(palette);
  const deepFrom = mixColors(primary, `#070B1A`, 0.5);
  const deepTo = mixColors(secondary, `#070B1A`, 0.32);
  const foreground = contrastText(deepFrom);
  const prefix = `ic-${motif.id}-${palette.id}-${styleId}-${variant}-${seed}`;
  const gradientId = `${prefix}-grad`;
  const glowId = `${prefix}-glow`;
  const clipId = `${prefix}-clip`;
  const [x1, y1, x2, y2] = gradientCoords(variant + seed + 1);
  const glowX = variant % 2 === 0 ? `380` : `132`;
  const glowY = variant % 2 === 0 ? `132` : `388`;

  const decorations =
    [
      `<circle cx="380" cy="130" r="140" fill="${accent}" fill-opacity="0.24" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="3"/><circle cx="132" cy="390" r="128" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="3"/><rect x="84" y="72" width="208" height="72" rx="36" fill="#FFFFFF" fill-opacity="0.1" stroke="#FFFFFF" stroke-opacity="0.22" stroke-width="3"/>`,
      `<rect x="84" y="150" width="292" height="292" rx="72" fill="#FFFFFF" fill-opacity="0.07" stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="3" transform="rotate(-16 256 256)"/><rect x="166" y="84" width="292" height="292" rx="72" fill="${accent}" fill-opacity="0.14" stroke="#FFFFFF" stroke-opacity="0.18" stroke-width="3" transform="rotate(14 256 256)"/><circle cx="414" cy="112" r="42" fill="#FFFFFF" fill-opacity="0.1" stroke="#FFFFFF" stroke-opacity="0.24" stroke-width="3"/>`,
      `<circle cx="256" cy="256" r="184" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="26"/><circle cx="392" cy="120" r="110" fill="${accent}" fill-opacity="0.2" stroke="#FFFFFF" stroke-opacity="0.2" stroke-width="3"/>`,
      `<path d="M40 308C150 236 270 380 472 280V472H40z" fill="#FFFFFF" fill-opacity="0.08"/><path d="M40 360C180 300 300 430 472 340V472H40z" fill="${accent}" fill-opacity="0.16"/><circle cx="388" cy="126" r="108" fill="url(#${glowId})" opacity="0.9"/>`,
    ][variant % 4] ?? ``;

  const defs = `<linearGradient id="${gradientId}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${deepFrom}"/><stop offset="1" stop-color="${deepTo}"/></linearGradient><radialGradient id="${glowId}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${accent}" stop-opacity="0.7"/><stop offset="0.55" stop-color="${accent}" stop-opacity="0.22"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient><clipPath id="${clipId}">${iconTileClip}</clipPath>`;

  const body = [
    `<rect x="40" y="32" width="432" height="432" rx="112" fill="url(#${gradientId})"/>`,
    `<g clip-path="url(#${clipId})"><circle cx="${glowX}" cy="${glowY}" r="230" fill="url(#${glowId})" opacity="0.55"/><g transform="rotate(${seed * 15} 256 256)">${decorations}</g></g>`,
    `<circle cx="256" cy="256" r="150" fill="url(#${glowId})" opacity="0.4"/>`,
    `<rect x="43" y="35" width="426" height="426" rx="109" fill="none" stroke="#FFFFFF" stroke-opacity="0.16" stroke-width="3"/>`,
    renderGlyph(motif, foreground, 20, letter),
  ].join(``);

  return iconSvg(`${motif.label} — ${palette.name}`, defs, body);
};

const STYLE_LABELS: Record<IconStyleId, string> = {
  flat: `Плоская графика`,
  layered: `Слои и стекло`,
  line: `Контур`,
  soft: `Мягкий градиент`,
};

const STYLE_DESCRIPTIONS: Record<IconStyleId, string> = {
  flat: `плоская геометрия без теней`,
  layered: `многослойное стекло со свечением`,
  line: `контурный глиф на светлой подложке`,
  soft: `объёмная плитка с мягким градиентом и тенью`,
};

const VARIANT_LABELS: Record<IconStyleId, readonly string[]> = {
  flat: [`Смелый акцент`, `Круглая плитка`, `Чёткий контраст`, `Геометричная рамка`],
  layered: [`Стеклянные блики`, `Парящие слои`, `Неоновое свечение`, `Волны света`],
  line: [`Тонкий контур`, `Двойная рамка`, `Акцентный круг`, `Мягкая подложка`],
  soft: [`Мягкий градиент`, `Тёплый свет`, `Глубокий объём`, `Лёгкая диагональ`],
};

const MIXED_ICON_STYLES: readonly IconStyleId[] = [`soft`, `flat`, `line`, `layered`];

const normalizeIconStyle = (style: string): IconStyleId => {
  const normalized = style.trim().toLocaleLowerCase(`en-US`);
  if (normalized === `flat` || normalized === `line` || normalized === `layered` || normalized === `glass`) {
    return normalized === `glass` ? `layered` : normalized;
  }

  return `soft`;
};

export type GenerateIconInput = { count?: number; paletteId: string; prompt: string; style: string };

export const generateIconConcepts = ({ count = 4, paletteId, prompt, style }: GenerateIconInput): StudioAsset[] => {
  const palette = paletteById(paletteId);
  const { letter, motif } = detectIconMotif(prompt);
  const requested = style.trim().toLocaleLowerCase(`en-US`);
  const mixed = requested === `auto` || requested === `all` || requested === `mix`;
  const fixedStyle = normalizeIconStyle(style);
  const safeCount = Number.isFinite(count) ? Math.floor(count) : 4;
  const total = Math.max(1, Math.min(8, safeCount));

  return Array.from({ length: total }, (_item, index) => {
    const styleId = mixed ? (MIXED_ICON_STYLES[index % MIXED_ICON_STYLES.length] ?? `soft`) : fixedStyle;
    const variant = mixed ? Math.floor(index / MIXED_ICON_STYLES.length) % 4 : index % 4;
    const seed = mixed ? Math.floor(index / (MIXED_ICON_STYLES.length * 4)) : Math.floor(index / 4);
    const renderArgs: RenderIconArgs = { letter, motif, palette, seed, styleId, variant };

    const svg =
      styleId === `soft`
        ? renderSoftIcon(renderArgs)
        : styleId === `flat`
          ? renderFlatIcon(renderArgs)
          : styleId === `line`
            ? renderLineIcon(renderArgs)
            : renderLayeredIcon(renderArgs);

    const variantLabel = VARIANT_LABELS[styleId][variant] ?? `Вариант ${variant + 1}`;
    const suffix = seed > 0 ? `-${seed + 1}` : ``;

    return {
      description: `Иконка «${motif.label}»: ${STYLE_DESCRIPTIONS[styleId]}. ${motif.description}`,
      height: 512,
      id: `icon-${motif.id}-${palette.id}-${styleId}-${variant + 1}${suffix}`,
      kind: `svg`,
      label: `${motif.label} · ${variantLabel}`,
      meta: [STYLE_LABELS[styleId], palette.name, `512 × 512`],
      prompt,
      src: svgDataUrl(svg),
      svg,
      width: 512,
    };
  });
};

const normalizeWord = (value: string): string => value.toLocaleLowerCase(`ru-RU`).replaceAll(`ё`, `е`);
const stripPunctuation = (value: string): string => value.replaceAll(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ``);

const DESIGN_GENERIC_WORDS = new Set([
  `bold`,
  `brand`,
  `clean`,
  `create`,
  `design`,
  `emblem`,
  `icon`,
  `logo`,
  `logotype`,
  `make`,
  `minimal`,
  `minimalist`,
  `modern`,
  `new`,
  `please`,
  `sign`,
  `style`,
  `бренд`,
  `бренда`,
  `брендинг`,
  `дизайн`,
  `знак`,
  `знака`,
  `иконка`,
  `иконки`,
  `иконку`,
  `красивый`,
  `крупный`,
  `лаконичный`,
  `лого`,
  `логотип`,
  `логотипа`,
  `минимализм`,
  `минималистичного`,
  `минималистичный`,
  `нарисуй`,
  `новый`,
  `нужен`,
  `нужна`,
  `нужно`,
  `пожалуйста`,
  `премиальный`,
  `придумай`,
  `придумайте`,
  `простой`,
  `разработай`,
  `сделай`,
  `сделайте`,
  `современного`,
  `современный`,
  `создай`,
  `создайте`,
  `стиль`,
  `строгий`,
  `фирменного`,
  `фирменный`,
  `хочу`,
  `эмблема`,
  `эмблему`,
  `яркий`,
]);

const LEADING_ONLY_WORDS = new Set([
  `a`,
  `an`,
  `and`,
  `for`,
  `in`,
  `my`,
  `of`,
  `on`,
  `our`,
  `the`,
  `to`,
  `with`,
  `в`,
  `для`,
  `до`,
  `и`,
  `из`,
  `или`,
  `мое`,
  `моего`,
  `моей`,
  `мой`,
  `моя`,
  `на`,
  `наш`,
  `наша`,
  `нашего`,
  `нашей`,
  `о`,
  `об`,
  `от`,
  `по`,
  `под`,
  `про`,
  `с`,
  `своего`,
  `своей`,
  `свой`,
  `со`,
]);

const BUSINESS_GENERIC_WORDS = new Set([
  `cafe`,
  `coffee`,
  `company`,
  `shop`,
  `store`,
  `studio`,
  `агентства`,
  `агентство`,
  `бар`,
  `бара`,
  `барбершоп`,
  `барбершопа`,
  `бюро`,
  `доставка`,
  `доставки`,
  `кафе`,
  `клиника`,
  `клиники`,
  `компании`,
  `компанию`,
  `компания`,
  `кофейни`,
  `кофейню`,
  `кофейня`,
  `курса`,
  `курсы`,
  `магазин`,
  `магазина`,
  `пекарни`,
  `пекарня`,
  `питомник`,
  `питомника`,
  `платформа`,
  `платформы`,
  `приложение`,
  `приложения`,
  `проект`,
  `проекта`,
  `ресторан`,
  `ресторана`,
  `салон`,
  `салона`,
  `сервис`,
  `сервиса`,
  `студии`,
  `студию`,
  `студия`,
  `фирма`,
  `фирмы`,
  `цветочного`,
  `цветочный`,
  `школа`,
  `школы`,
]);

const ALL_GENERIC_WORDS = new Set([...DESIGN_GENERIC_WORDS, ...LEADING_ONLY_WORDS, ...BUSINESS_GENERIC_WORDS]);

const QUOTE_PATTERNS: readonly RegExp[] = [
  /«([^»]{1,80})»/u,
  /"([^"]{1,80})"/u,
  /“([^”]{1,80})”/u,
  /„([^"“”]{1,80})["“”]/u,
  /'([^']{2,80})'/u,
  /`([^`]{2,80})`/u,
];

const TRAILING_CLAUSE =
  /\s+(?:в\s+(?:стиле|цвета|современ{2}|минималист|тёпл|тепл|ярк|строг|премиальн|пастельн|клас{2}ическ|лакон)|с\s+(?:использованием|помощью|акцентом|градиентом|минимализмом|иконкой|эмблемой|текстом|подписью|девизом|слоганом)|котор|чтобы|используя|на\s+основе)[\s\S]*$/iu;

const truncateBrandName = (value: string, maxLength: number): string => {
  const normalized = normalizeText(value);
  if (normalized.length <= maxLength) {
    return normalized;
  }
  const slice = normalized.slice(0, maxLength);
  const lastSpace = slice.lastIndexOf(` `);
  if (lastSpace >= Math.floor(maxLength * 0.45)) {
    return slice.slice(0, lastSpace).trim();
  }

  return `${normalized.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
};

const capitalizeBrand = (value: string): string => {
  const [first = ``, second = ``] = value;
  if (first === ``) {
    return value;
  }
  const upper = first.toLocaleUpperCase(`ru-RU`);
  if (first !== upper && (second === `` || second === second.toLocaleLowerCase(`ru-RU`))) {
    return `${upper}${value.slice(1)}`;
  }

  return value;
};

const cleanBrandCandidate = (raw: string, stripBusiness: boolean): string | undefined => {
  let candidate = normalizeText(raw.replaceAll(/\r?\n/gu, ` `));
  candidate = candidate
    .replace(/^["'`«»“”„]+/u, ``)
    .replace(/["'`«»“”„]+$/u, ``)
    .trim();
  candidate = candidate.replace(TRAILING_CLAUSE, ``).trim();
  for (let pass = 0; pass < 5; pass += 1) {
    const tokens = candidate.split(` `).filter(token => token !== ``);
    if (tokens.length <= 1) {
      break;
    }
    const firstNormalized = normalizeWord(stripPunctuation(tokens[0] ?? ``));

    const generic =
      DESIGN_GENERIC_WORDS.has(firstNormalized) ||
      LEADING_ONLY_WORDS.has(firstNormalized) ||
      (stripBusiness && BUSINESS_GENERIC_WORDS.has(firstNormalized));
    if (!generic) {
      break;
    }
    candidate = tokens.slice(1).join(` `).trim();
  }
  candidate = candidate.replace(/[,.:;]+$/u, ``).trim();
  if (candidate === ``) {
    return undefined;
  }
  const normalizedTokens = candidate
    .split(` `)
    .map(token => normalizeWord(stripPunctuation(token)))
    .filter(token => token !== ``);
  if (normalizedTokens.every(token => ALL_GENERIC_WORDS.has(token))) {
    return undefined;
  }

  return /[0-9A-Za-zЁА-Яа-яё]/u.test(candidate) ? candidate : undefined;
};

const EXPLICIT_BRAND_PATTERNS: readonly { pattern: RegExp; stripBusiness: boolean }[] = [
  { pattern: /под\s+названием\s+["'«“„]?([^\n",.;»“”]+)/iu, stripBusiness: true },
  { pattern: /(?:called|named)\s+["'«“„]?([^\n",.;»“”]+)/iu, stripBusiness: false },
  {
    pattern:
      /(?:название|назови|нейминг|имя)\s*(?:(?:бренда|компани{2}|марки|проекта|заведения|магазина|кафе|студи{2})\s*)?(?:[\-:–—]\s*|["'«“„])([^\n"»“”]+)/iu,
    stripBusiness: true,
  },
  {
    pattern:
      /(?:название|назови|нейминг)\s+(?:(?:бренда|компани{2}|марки|проекта|заведения|магазина|кафе|студи{2})\s*)?([^\n,.;]+)/iu,
    stripBusiness: true,
  },
  { pattern: /бренд\s*[\-:–—]\s*([^\n,.;]+)/iu, stripBusiness: true },
  { pattern: /для\s+([^\n,.;]+)/iu, stripBusiness: true },
];

export const extractBrandName = (prompt: string): string => {
  const text = normalizeText(prompt);
  if (text === ``) {
    return `Бренд`;
  }
  let bestQuote: undefined | { candidate: string; index: number };
  for (const pattern of QUOTE_PATTERNS) {
    const match = pattern.exec(text);
    if (match === null) {
      continue;
    }
    const candidate = cleanBrandCandidate(match[1] ?? ``, false);
    if (candidate !== undefined && (bestQuote === undefined || match.index < bestQuote.index)) {
      bestQuote = { candidate, index: match.index };
    }
  }
  if (bestQuote !== undefined) {
    return truncateBrandName(capitalizeBrand(bestQuote.candidate), 28);
  }
  for (const { pattern, stripBusiness } of EXPLICIT_BRAND_PATTERNS) {
    const match = pattern.exec(text);
    if (match === null) {
      continue;
    }
    const candidate = cleanBrandCandidate(match[1] ?? ``, stripBusiness);
    if (candidate !== undefined) {
      return truncateBrandName(capitalizeBrand(candidate), 28);
    }
  }
  const significant = text
    .split(/[^-0-9A-Za-zЁА-Яа-яё]+/u)
    .map(token => token.trim())
    .filter(token => {
      if (token.length < 2) {
        return false;
      }
      const normalized = normalizeWord(token);

      return !ALL_GENERIC_WORDS.has(normalized) && !DESIGN_GENERIC_WORDS.has(normalized);
    })
    .slice(0, 2);
  if (significant.length === 0) {
    return `Бренд`;
  }
  const fallback = significant.map(token => capitalizeBrand(token)).join(` `);

  return truncateBrandName(fallback, 28);
};

type LogoColors = {
  accent: string;
  background: string;
  brand: string;
  markForeground: string;
  primary: string;
  secondary: string;
  text: string;
};

type LogoDirection = `combo` | `sign` | `wordmark`;

const resolveLogoColors = (palette: StudioPalette): LogoColors => {
  const { accent, primary, secondary } = resolvePalette(palette);
  const background = palette.dark ? mixColors(primary, `#050814`, 0.78) : mixColors(`#FFFFFF`, primary, 0.05);
  const text = contrastText(background);
  const brand = readableColor(background, primary, text);
  const accentOnBackground = readableColor(background, accent, readableColor(background, secondary, brand));
  const secondaryOnBackground = readableColor(background, secondary, brand);

  return {
    accent: accentOnBackground,
    background,
    brand,
    markForeground: contrastText(primary),
    primary,
    secondary: secondaryOnBackground,
    text,
  };
};

const nameInitials = (name: string): string => {
  const parts = normalizeText(name)
    .split(` `)
    .map(part => stripPunctuation(part))
    .filter(part => part !== ``);

  const letters = parts.map(part => [...part][0] ?? ``).filter(letter => /[0-9A-Za-zЁА-Яа-яё]/u.test(letter));
  const first = letters[0];
  if (first === undefined) {
    return `S`;
  }
  const second = letters[1];

  return (second === undefined ? first : `${first}${second}`).toLocaleUpperCase(`ru-RU`);
};

const logoBackdrop = (colors: LogoColors): string =>
  `<rect width="640" height="360" fill="${colors.background}"/><circle cx="604" cy="34" r="150" fill="${colors.secondary}" opacity="0.10"/><circle cx="30" cy="340" r="130" fill="${colors.brand}" opacity="0.08"/>`;

const wrapLogo = (ariaLabel: string, body: string): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360" role="img" aria-label="${escapeXml(ariaLabel)}">${body}</svg>`;

const fitFontSize = (text: string, maxWidth: number, maxSize: number, minSize: number): number =>
  Math.max(minSize, Math.min(maxSize, Math.floor(maxWidth / (Math.max([...text].length, 1) * 0.58))));

const renderSignLogo = (name: string, palette: StudioPalette): string => {
  const colors = resolveLogoColors(palette);
  const initials = nameInitials(name);
  const fontSize = initials.length > 1 ? 72 : 92;
  const baseline = 180 + fontSize * 0.34;

  const body = [
    logoBackdrop(colors),
    `<circle cx="320" cy="180" r="140" fill="${colors.brand}" opacity="0.08"/>`,
    `<circle cx="320" cy="180" r="104" fill="${colors.primary}"/>`,
    `<path d="M236 146a104 104 0 0 1 66-62" fill="none" stroke="${colors.markForeground}" stroke-opacity="0.22" stroke-width="10" stroke-linecap="round"/>`,
    `<circle cx="320" cy="180" r="124" fill="none" stroke="${colors.accent}" stroke-width="5" stroke-dasharray="150 44" stroke-linecap="round" transform="rotate(-58 320 180)"/>`,
    `<circle cx="414" cy="260" r="16" fill="${colors.accent}"/>`,
    `<text x="320" y="${baseline}" text-anchor="middle" font-family="${STUDIO_FONT}" font-size="${fontSize}" font-weight="800" letter-spacing="-1" fill="${colors.markForeground}">${escapeXml(initials)}</text>`,
  ].join(``);

  return wrapLogo(`Логотип «${name}»: знак-монограмма`, body);
};

const renderWordmarkLogo = (name: string, palette: StudioPalette): string => {
  const colors = resolveLogoColors(palette);
  const displayName = truncateBrandName(name === `` ? `Бренд` : name, 30);
  const fontSize = fitFontSize(displayName, 500, 96, 30);
  const estimatedWidth = Math.min(520, [...displayName].length * fontSize * 0.58);
  const baseline = 180 + fontSize * 0.33;
  const underlineWidth = Math.max(48, Math.min(96, estimatedWidth * 0.22));
  const underlineY = Math.min(316, baseline + 26);
  const underlineX = 320 - underlineWidth / 2;

  const body = [
    logoBackdrop(colors),
    `<text x="320" y="${baseline}" text-anchor="middle" font-family="${STUDIO_FONT}" font-size="${fontSize}" font-weight="800" letter-spacing="${fontSize > 56 ? -1.5 : -0.5}" fill="${colors.brand}">${escapeXml(displayName)}</text>`,
    `<rect x="${underlineX}" y="${underlineY}" width="${underlineWidth}" height="8" rx="4" fill="${colors.accent}"/>`,
    `<circle cx="${underlineX - 16}" cy="${underlineY + 4}" r="4" fill="${colors.accent}" opacity="0.55"/>`,
    `<circle cx="${underlineX + underlineWidth + 16}" cy="${underlineY + 4}" r="4" fill="${colors.accent}" opacity="0.55"/>`,
  ].join(``);

  return wrapLogo(`Логотип «${name}»: текстовый логотип`, body);
};

const renderComboLogo = (name: string, palette: StudioPalette): string => {
  const colors = resolveLogoColors(palette);
  const displayName = truncateBrandName(name === `` ? `Бренд` : name, 26);
  const initials = nameInitials(displayName);
  const fontSize = fitFontSize(displayName, 330, 58, 24);
  const textWidth = Math.min(360, [...displayName].length * fontSize * 0.58);
  const badgeSize = 104;
  const gap = 26;
  const totalWidth = badgeSize + gap + textWidth;
  const startX = (640 - totalWidth) / 2;
  const badgeX = startX;
  const badgeY = 180 - badgeSize / 2;
  const textX = badgeX + badgeSize + gap;
  const baseline = 180 + fontSize * 0.33;
  const monogramSize = initials.length > 1 ? 40 : 50;

  const body = [
    logoBackdrop(colors),
    `<rect x="${badgeX}" y="${badgeY}" width="${badgeSize}" height="${badgeSize}" rx="30" fill="${colors.primary}"/>`,
    `<path d="M${badgeX + 20} ${badgeY + 22}a30 30 0 0 1 20-14" fill="none" stroke="${colors.markForeground}" stroke-opacity="0.24" stroke-width="7" stroke-linecap="round"/>`,
    `<circle cx="${badgeX + badgeSize + 4}" cy="${badgeY - 4}" r="13" fill="${colors.accent}" stroke="${colors.background}" stroke-width="4"/>`,
    `<text x="${badgeX + badgeSize / 2}" y="${badgeY + badgeSize / 2 + monogramSize * 0.34}" text-anchor="middle" font-family="${STUDIO_FONT}" font-size="${monogramSize}" font-weight="800" fill="${colors.markForeground}">${escapeXml(initials)}</text>`,
    `<text x="${textX}" y="${baseline}" text-anchor="start" font-family="${STUDIO_FONT}" font-size="${fontSize}" font-weight="800" letter-spacing="-0.5" fill="${colors.brand}">${escapeXml(displayName)}</text>`,
    `<rect x="${textX}" y="${Math.min(300, baseline + 18)}" width="56" height="7" rx="3.5" fill="${colors.accent}"/>`,
  ].join(``);

  return wrapLogo(`Логотип «${name}»: комбинированный логотип`, body);
};

const LOGO_DIRECTION_META: Record<LogoDirection, { description: string; label: string }> = {
  combo: {
    description: `Знак с монограммой и название в одной горизонтальной композиции.`,
    label: `Комбинированный логотип`,
  },
  sign: {
    description: `Круглый знак с монограммой — компактный вариант для аватара и иконки.`,
    label: `Знак-монограмма`,
  },
  wordmark: {
    description: `Текстовый логотип с акцентным подчёркиванием — ставка на название.`,
    label: `Текстовый логотип`,
  },
};

export type GenerateLogoInput = { direction?: string; name: string; paletteId: string; prompt: string };

export const generateLogoConcepts = ({
  direction = `all`,
  name,
  paletteId,
  prompt,
}: GenerateLogoInput): StudioAsset[] => {
  const palette = paletteById(paletteId);
  const cleanName = normalizeText(name) === `` ? extractBrandName(prompt) : normalizeText(name);
  const requested = direction.trim().toLocaleLowerCase(`en-US`);

  const directions: readonly LogoDirection[] =
    requested === `sign` || requested === `wordmark` || requested === `combo`
      ? [requested]
      : [`sign`, `wordmark`, `combo`];

  const hash = hashString(`${cleanName}|${prompt}|${palette.id}`);

  return directions.map(item => {
    const svg =
      item === `sign`
        ? renderSignLogo(cleanName, palette)
        : item === `wordmark`
          ? renderWordmarkLogo(cleanName, palette)
          : renderComboLogo(cleanName, palette);

    const meta = LOGO_DIRECTION_META[item];

    return {
      description: `${meta.description} Палитра «${palette.name}».`,
      height: 360,
      id: `logo-${item}-${palette.id}-${hash}`,
      kind: `svg`,
      label: meta.label,
      meta: [meta.label, palette.name, `640 × 360`],
      prompt,
      src: svgDataUrl(svg),
      svg,
      width: 640,
    };
  });
};

// ---------- Greeting card ----------

export type RenderGreetingInput = {
  message: string;
  occasion: string;
  paletteId: string;
  recipient: string;
  signature: string;
  templateId: string;
};

const wrapGreetingText = (value: string, maxChars: number) => {
  const words = normalizeText(value).split(` `).filter(Boolean);
  const lines: string[] = [];
  let current = ``;
  for (const word of words) {
    const candidate = current === `` ? word : `${current} ${word}`;
    if (candidate.length <= maxChars || current === ``) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== ``) {
    lines.push(current);
  }

  return lines;
};

const greetingLinesSvg = (lines: readonly string[], options: { lineHeight: number; startY: number; x: number }) =>
  lines
    .map(
      (line, index) =>
        `<tspan x="${options.x}" y="${options.startY + index * options.lineHeight}">${escapeXml(line)}</tspan>`,
    )
    .join(``);

export const renderGreetingCard = ({
  message,
  occasion,
  paletteId,
  recipient,
  signature,
  templateId,
}: RenderGreetingInput): string => {
  const palette = greetingPaletteById(paletteId);
  const template = greetingTemplateById(templateId);
  const cleanMessage = normalizeText(message) === `` ? `С праздником!` : normalizeText(message);
  const cleanOccasion = normalizeText(occasion);
  const cleanRecipient = normalizeText(recipient);
  const cleanSignature = normalizeText(signature);
  const long = cleanMessage.length > 260;
  const mid = cleanMessage.length > 150;
  const fontSize = long ? 42 : mid ? 50 : 58;
  const maxChars = long ? 34 : mid ? 29 : 25;
  const lines = wrapGreetingText(cleanMessage, maxChars).slice(0, 10);
  const lineHeight = Math.round(fontSize * 1.42);
  const blockHeight = lines.length * lineHeight;
  const messageStartY = 760 - blockHeight / 2 + fontSize * 0.35;
  const serif = template.id === `bold` ? STUDIO_FONT : FONT_SERIF;
  const weight = template.id === `bold` ? `800` : `400`;
  const centered = template.id !== `minimal`;
  const x = centered ? 600 : 150;
  const anchor = centered ? `middle` : `start`;

  const defs = `
    <defs>
      <linearGradient id="greeting-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${palette.from}"/>
        <stop offset="100%" stop-color="${palette.to}"/>
      </linearGradient>
      <radialGradient id="greeting-glow" cx="50%" cy="35%" r="65%">
        <stop offset="0%" stop-color="${palette.soft}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${palette.soft}" stop-opacity="0"/>
      </radialGradient>
      <filter id="greeting-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="18" stdDeviation="24" flood-color="${palette.ink}" flood-opacity="0.14"/>
      </filter>
    </defs>`;

  const backdrop = `
    <rect width="1200" height="1500" fill="url(#greeting-bg)"/>
    <rect width="1200" height="1500" fill="url(#greeting-glow)"/>`;

  const templateArt =
    template.id === `bold`
      ? `
        <circle cx="1040" cy="180" r="240" fill="${palette.accent}" opacity="0.92"/>
        <circle cx="130" cy="1330" r="300" fill="${palette.accent}" opacity="0.22"/>
        <rect x="84" y="254" width="104" height="14" rx="7" fill="${palette.accent}"/>
        <path d="M940 1120c80-140 190-170 250-250" fill="none" stroke="${palette.accent}" stroke-width="18" stroke-linecap="round" opacity="0.5"/>
      `
      : template.id === `minimal`
        ? `
        <rect x="74" y="74" width="1052" height="1352" rx="8" fill="none" stroke="${palette.ink}" stroke-opacity="0.18" stroke-width="2"/>
        <line x1="150" y1="304" x2="330" y2="304" stroke="${palette.accent}" stroke-width="5" stroke-linecap="round"/>
        <circle cx="1000" cy="1230" r="86" fill="${palette.accent}" opacity="0.12"/>
        <circle cx="1000" cy="1230" r="50" fill="none" stroke="${palette.accent}" stroke-width="4" opacity="0.5"/>
      `
        : `
        <rect x="62" y="62" width="1076" height="1376" rx="${template.id === `warm` ? `68` : `16`}" fill="none" stroke="${palette.accent}" stroke-width="4" opacity="0.5"/>
        <rect x="86" y="86" width="1028" height="1328" rx="${template.id === `warm` ? `52` : `8`}" fill="none" stroke="${palette.ink}" stroke-opacity="0.12" stroke-width="2"/>
        <g opacity="0.55" fill="none" stroke="${palette.accent}" stroke-width="5" stroke-linecap="round">
          <path d="M140 260c70-80 160-86 230-18"/>
          <path d="M1060 1240c-70 84-168 88-240 20"/>
        </g>
        <g fill="${palette.accent}" opacity="0.18">
          <circle cx="1030" cy="210" r="120"/>
          <circle cx="160" cy="1300" r="150"/>
        </g>
        <g fill="${palette.accent}" opacity="0.7">
          <circle cx="185" cy="195" r="7"/>
          <circle cx="222" cy="160" r="4"/>
          <circle cx="1012" cy="1328" r="6"/>
        </g>`;

  const occasionLabel = cleanOccasion === `` ? `` : cleanOccasion.toLocaleUpperCase(`ru-RU`);

  const recipientSvg =
    cleanRecipient === ``
      ? ``
      : `<text x="600" y="${cleanOccasion === `` ? 292 : 330}" text-anchor="middle" font-family="${STUDIO_FONT}" font-size="34" font-weight="700" letter-spacing="6" fill="${palette.ink}" fill-opacity="0.86">${escapeXml(cleanRecipient.toLocaleUpperCase(`ru-RU`))}</text>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1500" viewBox="0 0 1200 1500">
${defs}
${backdrop}
${templateArt}
<g filter="url(#greeting-shadow)">
  <rect x="${template.id === `minimal` ? 110 : 120}" y="${template.id === `minimal` ? 110 : 130}" width="${template.id === `minimal` ? 980 : 960}" height="${template.id === `minimal` ? 1280 : 1240}" rx="${template.id === `warm` ? 46 : 22}" fill="${palette.soft}" fill-opacity="${template.id === `bold` ? `0.94` : `0.72`}"/>
</g>
${
  occasionLabel === ``
    ? ``
    : `<text x="600" y="236" text-anchor="middle" font-family="${STUDIO_FONT}" font-size="26" font-weight="750" letter-spacing="8" fill="${palette.accent}">${escapeXml(occasionLabel)}</text>`
}
${recipientSvg}
<text x="${x}" y="${messageStartY}" text-anchor="${anchor}" font-family="${serif}" font-size="${fontSize}" font-weight="${weight}" fill="${palette.ink}">
  ${greetingLinesSvg(lines, { lineHeight, startY: messageStartY, x })}
</text>
${
  cleanSignature === ``
    ? ``
    : `<text x="600" y="1258" text-anchor="middle" font-family="${FONT_SERIF}" font-size="38" font-style="italic" fill="${palette.ink}" fill-opacity="0.82">${escapeXml(cleanSignature)}</text>`
}
<g transform="translate(600 1376)" fill="${palette.accent}">
  <path d="M0-16 5-5 16 0 5 5 0 16-5 5-16 0-5-5Z"/>
  <circle cx="-34" cy="0" r="4" opacity="0.55"/>
  <circle cx="34" cy="0" r="4" opacity="0.55"/>
</g>
</svg>`;
};
