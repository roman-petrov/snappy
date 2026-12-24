/* eslint-disable unicorn/filename-case, vitest/prefer-strict-equal */
import { describe, expect, it } from "vitest";

import {
  analyticsInsights,
  buildChartData,
  coerceTable,
  parseDelimited,
  parseNumber,
  SAMPLE_TABLES,
  tableToCsv,
} from "./data";

describe(`Studio data helpers`, () => {
  it(`parses quoted CSV with comma, semicolon and Russian numbers`, () => {
    const csv = `Категория;Продажи;Доля\n"Кофе, зерно";"1 250,5";"42,5%"\nЧай;800;30%`;
    const table = parseDelimited(csv);

    expect(table.columns).toEqual([`Категория`, `Продажи`, `Доля`]);
    expect(table.rows).toEqual([
      [`Кофе, зерно`, 1250.5, 42.5],
      [`Чай`, 800, 30],
    ]);
  });

  it(`coerces rows to the table width and detects numeric columns`, () => {
    const table = coerceTable({
      columns: [`Город`, `Продажи`, `Комментарий`],
      rows: [
        [`Москва`, `1 000`, ``],
        [`Казань`, `250,5`],
      ],
    });

    expect(table.numericColumns).toEqual([`Продажи`]);
    expect(table.textColumns).toEqual([`Город`, `Комментарий`]);
    expect(table.rows[1]).toEqual([`Казань`, 250.5, ``]);
  });

  it(`parses numbers and rejects arbitrary text`, () => {
    expect(parseNumber(`1 234,5 ₽`)).toBeUndefined();
    expect(parseNumber(`-42.5%`)).toBe(-42.5);
    expect(parseNumber(`abc`)).toBeUndefined();
  });

  it(`groups chart data by dimension and keeps numeric metrics`, () => {
    const table = {
      columns: [`Регион`, `Выручка`, `Заказы`],
      rows: [
        [`Центр`, 100, 2],
        [`Юг`, 50, 1],
        [`Центр`, 25, 1],
      ],
    };

    const built = buildChartData(table, `Регион`, `Выручка`);

    expect(built.metrics).toEqual([`Выручка`, `Заказы`]);
    expect(built.chart.data).toEqual([
      { label: `Центр`, value: 125 },
      { label: `Юг`, value: 50 },
    ]);
    expect(built.chart.unit).toBe(`₽`);
  });

  it(`builds deterministic insights and exports CSV`, () => {
    const sample = SAMPLE_TABLES.budget;
    const built = buildChartData(sample.table, `Категория`, `Факт`);
    const insights = analyticsInsights(sample.table, built.chart);

    expect(insights[0]).toContain(`Команда`);

    const csv = tableToCsv(built.table);

    expect(csv.startsWith(`\uFEFF`)).toBe(true);
    expect(csv).toContain(`Категория;План;Факт;Отклонение`);
  });
});
