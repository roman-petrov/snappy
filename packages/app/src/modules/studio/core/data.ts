/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-base-to-string, @typescript-eslint/no-magic-numbers, @typescript-eslint/prefer-destructuring, @typescript-eslint/prefer-nullish-coalescing, functional/immutable-data, no-continue, no-useless-escape, prefer-destructuring, prefer-named-capture-group, regexp/hexadecimal-escape, regexp/letter-case, regexp/no-dupe-disjunctions, regexp/no-unused-capturing-group, regexp/prefer-named-capture-group, regexp/unicode-escape, unicorn/filename-case, unicorn/no-array-sort, unicorn/no-null */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
import type { StudioChartSpec, StudioTableSpec } from "./types";

export type BuiltChartData = {
  chart: StudioChartSpec;
  dimensions: string[];
  metrics: string[];
  table: StudioTableSpec;
};

export type CoercedTable = {
  columns: string[];
  numericColumns: string[];
  rows: (number | string)[][];
  textColumns: string[];
};

const NUMBER_RE = /^[+\-]?(?:\d{1,3}(?:[ \u00A0]\d{3})+|\d+)(?:[,.]\d+)?\s*%?$/u;

const normalizeHeader = (value: unknown, index: number) => {
  const text = typeof value === `string` ? value.trim() : String(value ?? ``).trim();

  return text === `` ? `Колонка ${index + 1}` : text;
};

const uniqueColumns = (columns: readonly string[]) => {
  const seen = new Map<string, number>();

  return columns.map(column => {
    const count = (seen.get(column) ?? 0) + 1;
    seen.set(column, count);

    return count === 1 ? column : `${column} ${count}`;
  });
};

export const parseNumber = (value: unknown): number | undefined => {
  if (typeof value === `number`) {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value !== `string`) {
    return undefined;
  }
  const trimmed = value.trim();
  if (trimmed === `` || !NUMBER_RE.test(trimmed)) {
    return undefined;
  }
  const percent = trimmed.endsWith(`%`);
  const normalized = trimmed.replace(/%$/u, ``).replaceAll(/\s/gu, ``).replace(`,`, `.`);
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) {
    return undefined;
  }

  return percent ? parsed : parsed;
};

const coerceCell = (value: unknown): number | string => {
  if (typeof value === `number`) {
    return Number.isFinite(value) ? value : ``;
  }
  if (typeof value === `string`) {
    const parsed = parseNumber(value);

    return parsed === undefined ? value.trim() : parsed;
  }

  return value === null || value === undefined ? `` : String(value);
};

export const coerceTable = (table: unknown): CoercedTable => {
  const source = typeof table === `object` && table !== null ? (table as Partial<StudioTableSpec>) : {};
  const rawColumns = Array.isArray(source.columns) ? source.columns : [];
  const rawRows = Array.isArray(source.rows) ? source.rows : [];
  const width = Math.max(rawColumns.length, ...rawRows.map(row => (Array.isArray(row) ? row.length : 0)), 0);
  const columns = uniqueColumns(Array.from({ length: width }, (_, index) => normalizeHeader(rawColumns[index], index)));

  const rows = rawRows
    .filter((row): row is (number | string)[] => Array.isArray(row))
    .map(row => columns.map((_, index) => coerceCell(row[index])));

  const numericColumns = columns.filter((_, index) => {
    const values = rows.map(row => row[index]).filter(value => value !== ``);

    return values.length > 0 && values.every(value => typeof value === `number`);
  });

  const textColumns = columns.filter(column => !numericColumns.includes(column));

  return { columns, numericColumns, rows, textColumns };
};

export const parseDelimited = (input: string): StudioTableSpec => {
  const clean = input.replace(/^\uFEFF/u, ``).trim();
  if (clean === ``) {
    return { columns: [], rows: [] };
  }
  const lines = clean
    .split(/\r?\n/u)
    .map(line => line.trim())
    .filter(line => line !== ``);

  const first = lines[0] ?? ``;
  const delimiter = first.includes(`\t`) ? `\t` : first.includes(`;`) ? `;` : first.includes(`,`) ? `,` : null;
  if (delimiter === null) {
    return { columns: [], rows: [] };
  }
  const parseLine = (line: string) => {
    const cells: string[] = [];
    let current = ``;
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index] ?? ``;
      if (quoted) {
        if (char === `"`) {
          if (line[index + 1] === `"`) {
            current += `"`;
            index += 1;
          } else {
            quoted = false;
          }
        } else {
          current += char;
        }
      } else if (char === `"`) {
        quoted = true;
      } else if (char === delimiter) {
        cells.push(current.trim());
        current = ``;
      } else {
        current += char;
      }
    }
    cells.push(current.trim());

    return cells;
  };

  const headers = parseLine(first);
  const width = Math.max(1, headers.length);
  const columns = uniqueColumns(Array.from({ length: width }, (_, index) => normalizeHeader(headers[index], index)));

  const rawRows = lines
    .slice(1)
    .map(parseLine)
    .filter(cells => cells.some(cell => cell !== ``))
    .map(cells => columns.map((_, index) => coerceCell(cells[index] ?? ``)));

  return { columns, rows: rawRows };
};

const MAX_CHART_LABELS = 16;

export const buildChartData = (table: StudioTableSpec, dimension: string, metric: string): BuiltChartData => {
  const raw = coerceTable(table);
  const metrics = raw.numericColumns.length > 0 ? raw.numericColumns : [];
  const dimensions = raw.textColumns.length > 0 ? raw.textColumns : raw.columns.slice(0, 1);

  const safeMetric =
    raw.columns.includes(metric) && raw.numericColumns.includes(metric) ? metric : (raw.numericColumns[0] ?? ``);

  const safeDimension =
    raw.columns.includes(dimension) && raw.textColumns.includes(dimension)
      ? dimension
      : (raw.textColumns[0] ?? raw.columns[0] ?? ``);

  const dimensionIndex = raw.columns.indexOf(safeDimension);
  const metricIndex = raw.columns.indexOf(safeMetric);
  const grouped = new Map<string, { label: string; value: number }>();
  if (metricIndex !== -1) {
    for (const row of raw.rows) {
      const value = row[metricIndex];
      if (typeof value !== `number`) {
        continue;
      }
      const label = dimensionIndex === -1 ? String(grouped.size + 1) : String(row[dimensionIndex] ?? ``).trim() || `—`;
      const existing = grouped.get(label);
      if (existing === undefined) {
        grouped.set(label, { label, value });
      } else {
        existing.value += value;
      }
    }
  }
  const all = [...grouped.values()];

  const data =
    all.length > MAX_CHART_LABELS
      ? [
          ...all.slice(0, MAX_CHART_LABELS - 1),
          { label: `Остальные`, value: all.slice(MAX_CHART_LABELS - 1).reduce((sum, item) => sum + item.value, 0) },
        ]
      : all;

  const unit = /(%|дол|доля|конверс)/iu.test(safeMetric)
    ? `%`
    : /(₽|руб|выручк|бюджет|стоимост|цена|затрат|доход|расход)/iu.test(safeMetric)
      ? `₽`
      : undefined;

  const chart: StudioChartSpec = {
    data,
    kind: `bar`,
    subtitle: safeMetric === `` ? undefined : `${safeMetric}${safeDimension === `` ? `` : ` по ${safeDimension}`}`,
    title: safeMetric === `` ? `График` : `${safeMetric} по ${safeDimension || `строкам`}`,
    ...(unit === undefined ? {} : { unit }),
  };

  // Aggregated table for export keeps the dimension and every numeric metric.
  const metricIndexes = raw.numericColumns.map(column => raw.columns.indexOf(column));
  const aggregate = new Map<string, (number | string)[]>();
  if (metricIndexes.length > 0) {
    for (const row of raw.rows) {
      const label =
        dimensionIndex === -1 ? `Строка ${aggregate.size + 1}` : String(row[dimensionIndex] ?? ``).trim() || `—`;

      const existing = aggregate.get(label) ?? [label, ...metricIndexes.map(() => 0)];
      for (const [position, index] of metricIndexes.entries()) {
        const value = row[index];
        if (typeof value === `number`) {
          existing[position + 1] = Number(existing[position + 1] ?? 0) + value;
        }
      }
      aggregate.set(label, existing);
    }
  }
  const aggregateColumns = [safeDimension || `Строка`, ...raw.numericColumns];
  const aggregateRows = [...aggregate.values()].slice(0, 200);

  return { chart, dimensions, metrics, table: { columns: aggregateColumns, rows: aggregateRows } };
};

const formatInsightNumber = (value: number) =>
  new Intl.NumberFormat(`ru-RU`, { maximumFractionDigits: 1 }).format(value);

export const analyticsInsights = (table: StudioTableSpec, chart: StudioChartSpec): string[] => {
  const data = chart.data.filter(item => Number.isFinite(item.value));
  if (data.length === 0) {
    return [`Недостаточно числовых данных для выводов.`];
  }
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const sorted = [...data].sort((a, b) => b.value - a.value);
  const top = sorted[0];
  const bottom = sorted.at(-1);
  const unit = chart.unit ?? ``;
  const format = (value: number) => `${formatInsightNumber(value)}${unit === `` ? `` : ` ${unit}`}`;
  const insights: string[] = [];
  if (top !== undefined) {
    const share = total === 0 ? 0 : (top.value / total) * 100;
    insights.push(
      top.label === `Остальные`
        ? `Больше всего дают остальные категории: ${format(top.value)}.`
        : `Лидер — «${top.label}»: ${format(top.value)}${
            chart.unit === `%` ? `` : `, это ${formatInsightNumber(share)}% от суммы`
          }.`,
    );
  }
  if (bottom !== undefined && bottom.label !== top?.label) {
    insights.push(`Минимум — «${bottom.label}»: ${format(bottom.value)}.`);
  }
  if (data.length > 2) {
    const average = total / data.length;
    insights.push(`Среднее по ${data.length} позициям: ${format(average)}. Всего: ${format(total)}.`);
  }
  if (insights.length < 2) {
    insights.push(`Все значения рассчитаны из исходной таблицы (${coerceTable(table).rows.length} строк).`);
  }

  return insights.slice(0, 4);
};

const toCsvCell = (value: number | string) => {
  const text = typeof value === `number` ? String(value) : value;

  return /[\n\r";]/u.test(text) ? `"${text.replaceAll(`"`, `""`)}"` : text;
};

export const tableToCsv = (table: StudioTableSpec) => {
  const lines = [table.columns.map(toCsvCell).join(`;`), ...table.rows.map(row => row.map(toCsvCell).join(`;`))];

  return `\uFEFF${lines.join(`\r\n`)}`;
};

export const SAMPLE_TABLES: Record<`budget` | `sales` | `time`, { label: string; table: StudioTableSpec }> = {
  budget: {
    label: `Бюджет по категориям`,
    table: {
      columns: [`Категория`, `План`, `Факт`, `Отклонение`],
      rows: [
        [`Маркетинг`, 320_000, 348_000, 28_000],
        [`Продукт`, 540_000, 512_000, -28_000],
        [`Команда`, 610_000, 624_000, 14_000],
        [`Инфраструктура`, 180_000, 171_000, -9000],
        [`Офис`, 120_000, 132_000, 12_000],
        [`Подрядчики`, 210_000, 196_000, -14_000],
        [`Резерв`, 80_000, 42_000, -38_000],
      ],
    },
  },
  sales: {
    label: `Продажи по месяцам`,
    table: {
      columns: [`Месяц`, `Выручка`, `Заказы`, `Средний чек`],
      rows: [
        [`Январь`, 640_000, 820, 780],
        [`Февраль`, 710_000, 880, 807],
        [`Март`, 785_000, 960, 818],
        [`Апрель`, 760_000, 910, 835],
        [`Май`, 845_000, 1020, 828],
        [`Июнь`, 910_000, 1090, 835],
        [`Июль`, 980_000, 1180, 831],
        [`Август`, 930_000, 1120, 830],
        [`Сентябрь`, 1_040_000, 1260, 825],
        [`Октябрь`, 1_120_000, 1360, 824],
        [`Ноябрь`, 1_260_000, 1510, 834],
        [`Декабрь`, 1_410_000, 1720, 820],
      ],
    },
  },
  time: {
    label: `Время в приложениях`,
    table: {
      columns: [`Приложение`, `Часы в неделю`, `Пользователи`, `Доля`],
      rows: [
        [`Мессенджеры`, 8.4, 12_400, 26],
        [`Видео`, 7.1, 10_800, 22],
        [`Соцсети`, 5.8, 9800, 18],
        [`Музыка`, 3.4, 7200, 11],
        [`Работа`, 2.9, 5100, 9],
        [`Игры`, 2.4, 4300, 7],
        [`Другое`, 2.2, 3900, 7],
      ],
    },
  },
};
