import { z } from "zod";

const maxTitle = 140;
const maxParagraph = 1500;
const maxUrl = 2048;
const maxItems = 8;
const maxFacts = 4;
const maxBlocks = 6;
const maxColumns = 5;
const fivePointScale = 5;
const tenPointScale = 10;
const percentage = 100;
const title = () => z.string().trim().min(1).max(maxTitle);
const paragraph = () => z.string().trim().min(1).max(maxParagraph);
const heading = () => ({ summary: paragraph(), title: title() });
const sourceUrl = () => z.url({ protocol: /^https?$/u }).max(maxUrl);

const rating = () =>
  z
    .object({
      scale: z.literal([fivePointScale, tenPointScale, percentage]),
      source: title(),
      url: sourceUrl(),
      value: z.number().min(0).max(percentage),
    })
    .refine(({ scale, value }) => value <= scale);

const cardSection = () =>
  z.object({
    items: z.array(paragraph()).min(1).max(maxItems),
    layout: z.enum([`bullets`, `steps`, `text`]),
    title: title(),
  });

export const shortlist = z.lazy(() =>
  z.object({
    ...heading(),
    items: z
      .array(
        z.object({
          category: z.enum([`book`, `film`, `place`, `product`, `recipe`, `series`]).optional(),
          facts: z
            .array(z.object({ label: title(), value: title() }))
            .max(maxFacts)
            .optional(),
          fit: paragraph(),
          rating: rating().optional(),
          sections: z.array(cardSection()).max(maxBlocks).optional(),
          subtitle: title().optional(),
          tags: z.array(title()).max(maxFacts).optional(),
          title: title(),
          tradeoff: paragraph().optional(),
          url: sourceUrl().optional(),
        }),
      )
      .min(1)
      .max(maxItems),
  }),
);

export const lesson = z.lazy(() =>
  z.object({
    ...heading(),
    points: z.array(paragraph()).min(1).max(maxItems),
    questions: z
      .array(
        z.object({
          correct: z.literal([0, 1, 2]),
          explanation: paragraph(),
          options: z.tuple([title(), title(), title()]),
          question: title(),
        }),
      )
      .min(1)
      .max(maxItems),
  }),
);

export const checklist = z.lazy(() =>
  z.object({
    ...heading(),
    groups: z
      .array(z.object({ items: z.array(title()).min(1).max(maxItems), title: title() }))
      .min(1)
      .max(maxItems),
  }),
);

const block = () =>
  z.discriminatedUnion(`kind`, [
    z.object({ kind: z.literal(`cards`), result: shortlist }),
    z.object({ kind: z.literal(`checklist`), result: checklist }),
    z.object({ kind: z.literal(`lesson`), result: lesson }),
    z.object({ kind: z.literal(`text`), paragraphs: z.array(paragraph()).min(1).max(maxItems), title: title() }),
    z
      .object({
        columns: z.array(title()).min(2).max(maxColumns),
        kind: z.literal(`table`),
        rows: z.array(z.array(title()).min(2).max(maxColumns)).min(1).max(maxItems),
        title: title(),
      })
      .refine(({ columns, rows }) => rows.every(row => row.length === columns.length)),
  ]);

export const documentResult = z.lazy(() => z.object({ ...heading(), blocks: z.array(block()).min(1).max(maxBlocks) }));

export const documentDraft = z.lazy(() =>
  z.object({
    ...heading(),
    blocks: z
      .array(
        z.union([
          block(),
          z.object({
            childId: title().optional(),
            index: z.number().int().nonnegative().optional(),
            kind: z.literal(`reuse`),
          }),
        ]),
      )
      .min(1)
      .max(maxBlocks),
  }),
);
