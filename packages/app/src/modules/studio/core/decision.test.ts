/* eslint-disable @typescript-eslint/no-base-to-string, @typescript-eslint/require-await, no-duplicate-imports, unicorn/filename-case, unicorn/no-null, vitest/prefer-strict-equal */
import { describe, expect, it } from "vitest";

import type { StudioDecisionAdapter } from "./decision";

import {
  decideClarify,
  decideEditAction,
  decideIconStyle,
  decideRoute,
  detectMemoryCandidate,
  JevDecisionAdapter,
  localCanvasFormat,
  localEscalation,
  localImageSuitability,
  localRankCandidates,
  rankCandidates,
  scoreImageSuitability,
} from "./decision";

const fakeAdapter = (overrides: Partial<StudioDecisionAdapter>): StudioDecisionAdapter => ({
  choice: async () => undefined,
  noul: async () => undefined,
  score: async () => undefined,
  ...overrides,
});

describe(`route decisions`, () => {
  it(`routes basic scenarios locally`, async () => {
    await expect(decideRoute(`Сделай иконку для заметок`, [], { adapter: null })).resolves.toEqual({
      needsFreshSearch: false,
      scenario: `icon`,
    });
    await expect(decideRoute(`Логотип для кофейни «Тёплый угол»`, [], { adapter: null })).resolves.toEqual({
      needsFreshSearch: false,
      scenario: `logo`,
    });
    await expect(decideRoute(`Поздравь маму с днём рождения`, [], { adapter: null })).resolves.toMatchObject({
      scenario: `greeting`,
    });
    await expect(decideRoute(`Переделай интерьер`, [{ kind: `image` }], { adapter: null })).resolves.toMatchObject({
      scenario: `interior`,
    });
    await expect(decideRoute(`Построй отчёт по продажам`, [], { adapter: null })).resolves.toMatchObject({
      scenario: `analytics`,
    });
    await expect(decideRoute(`Найди лучшие фильмы 2026`, [], { adapter: null })).resolves.toEqual({
      needsFreshSearch: true,
      scenario: `ask`,
    });
    await expect(decideRoute(`Запомни: люблю тёмные тона`, [], { adapter: null })).resolves.toMatchObject({
      scenario: `memory`,
    });
  });

  it(`uses adapter choice when available and falls back on failure`, async () => {
    const adapter = fakeAdapter({ choice: async () => `logo` });

    await expect(decideRoute(`Сделай иконку`, [], { adapter })).resolves.toMatchObject({ scenario: `logo` });

    const broken = fakeAdapter({
      choice: async () => {
        throw new Error(`offline`);
      },
    });

    await expect(decideRoute(`Сделай иконку`, [], { adapter: broken })).resolves.toMatchObject({ scenario: `icon` });
  });

  it(`decides clarification with fallback`, async () => {
    const decision = { needsFreshSearch: false, scenario: `ask` as const };

    await expect(decideClarify(`сделай красиво`, decision, { adapter: null })).resolves.toBe(true);
    await expect(decideClarify(`Что такое CSS?`, decision, { adapter: null })).resolves.toBe(false);
    await expect(
      decideClarify(`Что такое CSS?`, decision, { adapter: fakeAdapter({ noul: async () => true }) }),
    ).resolves.toBe(true);
  });
});

describe(`format and style decisions`, () => {
  it(`picks canvas format`, () => {
    expect(localCanvasFormat({ scenario: `analytics` })).toBe(`report`);
    expect(localCanvasFormat({ scenario: `icon` })).toBe(`gallery`);
    expect(localCanvasFormat({ scenario: `interior` })).toBe(`compare`);
    expect(localCanvasFormat({ hasTable: true, scenario: `ask` })).toBe(`table`);
    expect(localCanvasFormat({ scenario: `ask` })).toBe(`cards`);
  });

  it(`picks icon style`, async () => {
    await expect(decideIconStyle(`мягкая 3d иконка`, { adapter: null })).resolves.toBe(`soft`);
    await expect(decideIconStyle(`тонкий контур`, { adapter: null })).resolves.toBe(`line`);
    await expect(decideIconStyle(`иконка`, { adapter: fakeAdapter({ choice: async () => `layered` }) })).resolves.toBe(
      `layered`,
    );
  });

  it(`escalates only for freshness, failure or complexity`, () => {
    expect(localEscalation({ needsFreshFacts: true }).target).toBe(`webSearch`);
    expect(localEscalation({ failedAttempts: 1 }).target).toBe(`webSearch`);
    expect(localEscalation({ promptLength: 5000 }).target).toBe(`webSearch`);
    expect(localEscalation({ promptLength: 1200 }).target).toBe(`chat`);
    expect(localEscalation({ needsFreshFacts: true, triedWebSearch: true }).target).toBe(`chat`);
  });
});

describe(`edits and images`, () => {
  it(`maps freeform edits`, async () => {
    await expect(decideEditAction(`Добавь больше света`, { adapter: null })).resolves.toBe(`brighter`);
    await expect(decideEditAction(`Сделай уютнее и теплее`, { adapter: null })).resolves.toBe(`warmer`);
    await expect(decideEditAction(`Убери лишнее, минимализм`, { adapter: null })).resolves.toBe(`minimal`);
    await expect(decideEditAction(`Ещё вариант`, { adapter: null })).resolves.toBe(`regenerate`);
    await expect(decideEditAction(`Расскажи о стиле`, { adapter: null })).resolves.toBe(`none`);
  });

  it(`scores image suitability`, async () => {
    expect(localImageSuitability({ height: 1080, mime: `image/png`, width: 1920 }).suitable).toBe(true);
    expect(localImageSuitability({ mime: `application/pdf` }).suitable).toBe(false);
    expect(localImageSuitability({ height: 100, mime: `image/png`, width: 120 }).suitable).toBe(true);
    expect(localImageSuitability({ mime: `image/png`, size: 60 * 1024 * 1024 }).suitable).toBe(false);

    const adapter = fakeAdapter({
      score: async () => [
        { id: `good`, score: 0.9 },
        { id: `bad`, score: 0.1 },
      ],
    });

    const scored = await scoreImageSuitability({ height: 1000, mime: `image/jpeg`, width: 1600 }, { adapter });

    expect(scored.score).toBe(90);
    expect(scored.suitable).toBe(true);
  });
});

describe(`memory candidates and ranking`, () => {
  it(`finds explicit and implicit candidates but leaves confirmation to UI`, async () => {
    const explicit = await detectMemoryCandidate(`Запомни: люблю тёмные тона`, { adapter: null });

    expect(explicit?.category).toBe(`color`);
    expect(explicit?.label).toBe(`люблю тёмные тона`);

    const implicit = await detectMemoryCandidate(`Я люблю минималистичные интерьеры`, { adapter: null });

    expect(implicit?.label).toBe(`Нравится`);
    expect(implicit?.value).toBe(`минималистичные интерьеры`);

    await expect(
      detectMemoryCandidate(`Я люблю минимализм`, { adapter: fakeAdapter({ noul: async () => false }) }),
    ).resolves.toBeUndefined();
    await expect(detectMemoryCandidate(`Просто вопрос`, { adapter: null })).resolves.toBeUndefined();
  });

  it(`ranks candidates by prompt and preferences`, async () => {
    const local = localRankCandidates(
      [
        { description: `coffee cup`, id: `a`, label: `Кофе` },
        { description: `music note`, id: `b`, label: `Музыка` },
      ],
      { preferences: [`люблю кофе`], prompt: `иконка кофе` },
    );

    expect(local[0]?.id).toBe(`a`);

    const adapter = fakeAdapter({
      score: async () => [
        { id: `b`, score: 90 },
        { id: `a`, score: 20 },
      ],
    });

    const ranked = await rankCandidates(
      [
        { id: `a`, label: `Кофе` },
        { id: `b`, label: `Музыка` },
      ],
      { prompt: `кофе` },
      { adapter },
    );

    expect(ranked[0]?.id).toBe(`b`);
  });
});

describe(`Jev adapter`, () => {
  it(`parses choice, noul and score responses`, async () => {
    const calls: string[] = [];

    const fetchImpl = async (input: Request | string | URL) => {
      const url = String(input);
      calls.push(url);
      if (url.endsWith(`/choice`)) {
        return Response.json({ result: `logo` }, { status: 200 });
      }
      if (url.endsWith(`/noul`)) {
        return Response.json({ answer: true }, { status: 200 });
      }

      return Response.json(
        {
          candidates: [
            { id: `b`, score: 140 },
            { id: `a`, score: 20 },
          ],
        },
        { status: 200 },
      );
    };

    const adapter = JevDecisionAdapter({ endpoint: `https://jev.local/`, fetch: fetchImpl });

    await expect(
      adapter.choice({ options: [{ id: `logo` }, { id: `icon` }], prompt: `x`, task: `route` }),
    ).resolves.toBe(`logo`);
    await expect(adapter.choice({ options: [{ id: `icon` }], prompt: `x`, task: `route` })).resolves.toBeUndefined();
    await expect(adapter.noul({ prompt: `x`, task: `clarify` })).resolves.toBe(true);
    await expect(
      adapter.score({ candidates: [{ id: `a` }, { id: `b` }], prompt: `x`, task: `ranking` }),
    ).resolves.toEqual([
      { id: `b`, score: 100 },
      { id: `a`, score: 20 },
    ]);
    expect(calls).toEqual([
      `https://jev.local/choice`,
      `https://jev.local/choice`,
      `https://jev.local/noul`,
      `https://jev.local/score`,
    ]);
  });

  it(`returns undefined on network errors and invalid payloads`, async () => {
    const failing = JevDecisionAdapter({
      endpoint: `https://jev.local`,
      fetch: async () => {
        throw new Error(`down`);
      },
    });

    await expect(failing.noul({ prompt: `x`, task: `clarify` })).resolves.toBeUndefined();

    const invalid = JevDecisionAdapter({
      endpoint: `https://jev.local`,
      fetch: async () => Response.json({ result: `nope` }, { status: 200 }),
    });

    await expect(invalid.choice({ options: [{ id: `icon` }], prompt: `x`, task: `route` })).resolves.toBeUndefined();
  });
});
