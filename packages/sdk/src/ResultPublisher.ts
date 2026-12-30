/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
import type { TaskPluginContext, TaskView } from "@snappy/tasks";
import type { z } from "zod";

import { AgentTool } from "@snappy/agent";

import { documentDraft, documentResult } from "./results/Results";

type Result = { summary: string; title: string };

export const createResultPublisher = (
  context: TaskPluginContext,
  { description, kind, schema }: { description: string; kind: string; schema: z.ZodType<Result> },
) => {
  let published: TaskView | undefined;

  const tool = AgentTool({
    description,
    execute: async value => {
      const view = { data: value, kind, text: value.summary, title: value.title };
      await context.setView(view);
      published = view;

      return context.locale === `ru` ? `Результат опубликован.` : `Result published.`;
    },
    inputSchema: schema,
  });

  return { tool, view: () => published };
};

const blocksOf = (view: TaskView | undefined): unknown[] => {
  if (view === undefined) {
    return [];
  }
  if (view.kind === `document`) {
    return documentResult.safeParse(view.data).data?.blocks ?? [];
  }
  if (view.kind === `text`) {
    return [{ kind: `text`, paragraphs: [view.text], title: view.title }];
  }

  return [{ kind: view.kind, result: view.data }];
};

export const createDocumentPublisher = (context: TaskPluginContext) => {
  const publisher = createResultPublisher(context, {
    description: `Publish document`,
    kind: `document`,
    schema: documentResult,
  });

  const tool = AgentTool({
    description: `Publish a complete document of up to six blocks. Prefer kind "reuse" to insert a finished child's structured result by childId, or omit childId for the previous document. Optional index selects one zero-based block. Mix with new blocks. Never copy an image as text.`,
    execute: async draft => {
      const children = draft.blocks.some(block => block.kind === `reuse` && block.childId !== undefined)
        ? ((await context.getTask())?.children ?? [])
        : [];

      const parts = draft.blocks.map(block => {
        if (block.kind !== `reuse`) {
          return [block];
        }
        const view =
          block.childId === undefined
            ? context.previousResult
            : children.find(child => child.id === block.childId && child.status === `done`)?.view;

        const blocks = blocksOf(view);

        return block.index === undefined ? blocks : blocks.slice(block.index, block.index + 1);
      });

      const result = documentResult.safeParse({ ...draft, blocks: parts.flat() });
      if (!result.success || parts.some(part => part.length === 0)) {
        return `Publication failed. Check completed child ids, supported block types, indexes and the six-block limit. Correct and republish.`;
      }

      return publisher.tool.execute(result.data);
    },
    inputSchema: documentDraft,
  });

  return { tool, view: publisher.view };
};
