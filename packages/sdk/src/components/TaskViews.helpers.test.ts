import type { TaskArtifact, TaskNode } from "@snappy/tasks";

/* @vitest-environment node */
/* eslint-disable unicorn/no-null */
import { $locale } from "@snappy/ui";
import { describe, expect, it } from "vitest";

import { inRussianLocale } from "../test/RussianLocale";
import { displayArtifacts, heroImageOf, isReportTask, reportFromTask, safeMediaUrl } from "./TaskViews.helpers";

const artifact = (input: Partial<TaskArtifact> & Pick<TaskArtifact, `id` | `kind`>): TaskArtifact => ({
  createdAt: `2026-01-01T00:00:00.000Z`,
  metadata: {},
  mime: ``,
  taskId: `task-1`,
  text: ``,
  title: ``,
  url: ``,
  ...input,
});

const node = (input: Partial<TaskNode> = {}): TaskNode => ({
  artifacts: [],
  autonomy: `auto`,
  budgetRub: null,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: null,
  finishedAt: null,
  goal: `Сделать`,
  humans: [],
  id: `task-1`,
  messages: [],
  model: null,
  models: {},
  parentRunId: null,
  parentTaskId: null,
  pluginId: `coding`,
  projectId: null,
  rootTaskId: `task-1`,
  spentRub: 0,
  status: `done`,
  steps: [],
  title: `Задача`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user-1`,
  view: { kind: `text`, text: `Готово.` },
  ...input,
});

describe(`safeMediaUrl`, () => {
  it(`keeps http media and raster data urls`, () =>
    inRussianLocale($locale, () => {
      expect(safeMediaUrl(`https://example.test/a.png`)).toBe(`https://example.test/a.png`);
      expect(safeMediaUrl(`data:image/png;base64,aaaa`)).toBe(`data:image/png;base64,aaaa`);
      expect(safeMediaUrl(`data:image/jpeg;base64,aaaa`)).toBe(`data:image/jpeg;base64,aaaa`);
      expect(safeMediaUrl(`data:image/gif;base64,aaaa`)).toBe(`data:image/gif;base64,aaaa`);
      expect(safeMediaUrl(`data:image/webp;base64,aaaa`)).toBe(`data:image/webp;base64,aaaa`);
    }));

  it(`rejects javascript, html and svg urls`, () =>
    inRussianLocale($locale, () => {
      expect(safeMediaUrl([`javascript`, `alert(1)`].join(`:`))).toBeUndefined();
      expect(safeMediaUrl(`data:text/html,<script>alert(1)</script>`)).toBeUndefined();
      expect(safeMediaUrl(`data:image/svg+xml;base64,aaaa`)).toBeUndefined();
      expect(safeMediaUrl(`/local/file.png`)).toBeUndefined();
    }));
});

describe(`reportFromTask`, () => {
  it(`classifies review states and does not treat empty review as pass`, () =>
    inRussianLocale($locale, () => {
      const stateFor = (data: NonNullable<TaskNode[`view`][`data`]>) =>
        reportFromTask(node({ view: { data, kind: `report` } })).reviewState;

      expect(stateFor({ files: [`src/a.ts`], review: `` })).toBe(`unverified`);
      expect(stateFor({ files: [`src/a.ts`], review: ``, reviewStatus: `pass` })).toBe(`unverified`);
      expect(stateFor({ files: [], review: `` })).toBe(`skipped`);
      expect(stateFor({ files: [`src/a.ts`], review: `Есть риск`, reviewStatus: `notes` })).toBe(`notes`);
      expect(stateFor({ files: [`src/a.ts`], review: `Проверено`, reviewStatus: `pass` })).toBe(`pass`);
    }));

  it(`removes the duplicated review tail from a saved report`, () =>
    inRussianLocale($locale, () => {
      const report = reportFromTask(
        node({
          view: {
            data: { review: `Замечаний нет.` },
            kind: `report`,
            text: `Сделал форму.\n\n**Ревью:** Замечаний нет.`,
          },
        }),
      );

      expect(report.done).toBe(`Сделал форму.`);
    }));

  it(`builds a structured report from real executor and review data`, () =>
    inRussianLocale($locale, () => {
      const report = reportFromTask(
        node({
          artifacts: [
            artifact({
              id: `r-1`,
              kind: `review`,
              metadata: { files: [`src/a.ts`], status: `notes` },
              text: `Проверь край.`,
              title: `Ревью`,
            }),
          ],
          view: {
            data: { checks: `bun test`, files: [`src/a.ts`], review: `Проверь край.`, reviewStatus: `notes` },
            kind: `report`,
            text: `Форма собрана.`,
            title: `Готово`,
          },
        }),
      );

      expect(report.done).toBe(`Форма собрана.`);
      expect(report.files).toStrictEqual([`src/a.ts`]);
      expect(report.review).toBe(`Проверь край.`);
      expect(report.reviewState).toBe(`notes`);
      expect(report.checks).toBe(`bun test`);
      expect(report.risks).toBeUndefined();
      expect(report.artifacts).toStrictEqual([]);
    }));

  it(`does not treat missing recognized checks as proof that none ran`, () =>
    inRussianLocale($locale, () => {
      expect(reportFromTask(node({ view: { kind: `report`, text: `Готово.` } })).checks).toBe(`Нет данных о проверках`);
      expect(
        reportFromTask(node({ view: { data: { checksKnown: true }, kind: `report`, text: `Готово.` } })).checks,
      ).toBe(`Нет данных о проверках`);
      expect(reportFromTask(node({ view: { data: { checks: `` }, kind: `report`, text: `Готово.` } })).checks).toBe(
        `Нет данных о проверках`,
      );
    }));

  it(`keeps old text views compatible without counting empty review as pass`, () =>
    inRussianLocale($locale, () => {
      const report = reportFromTask(
        node({
          artifacts: [
            artifact({ id: `r-1`, kind: `review`, metadata: { files: [`src/a.ts`] }, text: ``, title: `Ревью` }),
          ],
          view: { kind: `text`, text: `Сделал форму.\n\n**Ревью:** `, title: `Готово` },
        }),
      );

      expect(isReportTask(node({ view: { kind: `text`, text: `Сделал форму.` } }))).toBe(false);
      expect(report.done).toBe(`Сделал форму.`);
      expect(report.reviewState).toBe(`unverified`);
      expect(report.review).toBeUndefined();
    }));
});

describe(`displayArtifacts`, () => {
  it(`hides review, duplicates of the main result and repeated ids`, () =>
    inRussianLocale($locale, () => {
      const image = artifact({
        id: `img-1`,
        kind: `image`,
        mime: `image/png`,
        title: `Кадр`,
        url: `https://example.test/a.png`,
      });

      const items = displayArtifacts(
        node({
          artifacts: [
            image,
            image,
            artifact({ id: `r-1`, kind: `review`, text: `Ок`, title: `Ревью` }),
            artifact({ id: `t-1`, kind: `file`, text: `Готово.`, title: `Отчёт` }),
          ],
          view: { kind: `image`, text: `Готово.`, url: `https://example.test/a.png` },
        }),
        `https://example.test/a.png`,
      );

      expect(items.map(item => item.id)).toStrictEqual([]);
    }));
});

describe(`heroImageOf`, () => {
  it(`uses the image view url, then the first safe image artifact`, () =>
    inRussianLocale($locale, () => {
      expect(
        heroImageOf(node({ view: { kind: `image`, title: `Кадр`, url: `https://example.test/a.png` } })),
      ).toStrictEqual({ title: `Кадр`, url: `https://example.test/a.png` });
      expect(
        heroImageOf(
          node({
            artifacts: [
              artifact({
                id: `img-1`,
                kind: `image`,
                mime: `image/png`,
                title: `Открытка`,
                url: `https://example.test/card.png`,
              }),
            ],
            view: { kind: `text`, text: `Поздравляю!` },
          }),
        ),
      ).toStrictEqual({ title: `Открытка`, url: `https://example.test/card.png` });
      expect(heroImageOf(node({ view: { kind: `text`, text: `Готово.` } }))).toBeUndefined();
    }));
});
