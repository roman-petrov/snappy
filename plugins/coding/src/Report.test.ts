/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import { codingResult, parseReview } from "./Report";

describe(`parseReview`, () => {
  it(`does not invent success from an empty reviewer answer`, () => {
    expect(parseReview(``, [`src/a.ts`])).toStrictEqual({ review: ``, reviewState: `unverified` });
    expect(parseReview(`Вердикт: принято`, [`src/a.ts`])).toStrictEqual({ review: ``, reviewState: `unverified` });
  });

  it(`keeps a real verdict and skips review when nothing changed`, () => {
    expect(parseReview(`Вердикт: принято\nКрай закрыт.`, [`src/a.ts`])).toStrictEqual({
      review: `Край закрыт.`,
      reviewState: `pass`,
    });
    expect(parseReview(`Вердикт: замечания\nНет теста.`, [`src/a.ts`])).toStrictEqual({
      review: `Нет теста.`,
      reviewState: `notes`,
    });
    expect(parseReview(``, [])).toStrictEqual({ review: ``, reviewState: `skipped` });
  });
});

describe(`codingResult`, () => {
  it(`puts the executor answer in the report and leaves review out of the text`, () => {
    const result = codingResult({
      answer: `Форма собрана.`,
      files: [`src/a.ts`],
      review: `Вердикт: замечания\nНет теста.`,
    });

    expect(result.view.kind).toBe(`report`);
    expect(result.view.text).toBe(`Форма собрана.`);
    expect(result.view.data.review).toBe(`Нет теста.`);
    expect(result.view.data.reviewStatus).toBe(`notes`);
    expect(result.view.text).not.toContain(`Ревью`);
    expect(result.notice).toBe(`Ревью готово.`);
    expect(result.view.data.checks).toBeUndefined();
  });

  it(`keeps recognized checks and does not claim an empty list means none ran`, () => {
    const withChecks = codingResult({
      answer: `Форма собрана.`,
      checks: `Тесты: код 0`,
      files: [`src/a.ts`],
      review: `Вердикт: замечания\nНет теста.`,
    });

    const withoutChecks = codingResult({
      answer: `Форма собрана.`,
      checks: ``,
      files: [`src/a.ts`],
      review: `Вердикт: замечания\nНет теста.`,
    });

    expect(withChecks.view.data.checks).toBe(`Тесты: код 0`);
    expect(withoutChecks.view.data.checks).toBeUndefined();
    expect(`checksKnown` in withoutChecks.view.data).toBe(false);
    expect(`checksKnown` in withChecks.view.data).toBe(false);
  });

  it(`marks an empty review as unverified`, () => {
    const result = codingResult({ answer: `Форма собрана.`, files: [`src/a.ts`], review: `  ` });

    expect(result.view.data.reviewStatus).toBe(`unverified`);
    expect(result.artifact.text).toBe(``);
    expect(result.notice).toBe(`Изменения не проверены.`);
  });
});
