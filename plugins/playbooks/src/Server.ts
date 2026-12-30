/* eslint-disable functional/no-expression-statements */
import { checklist, lesson, shortlist } from "@snappy/sdk/result-schema";
import {
  createAssistantTools,
  createResultPublisher,
  defineServerPlugin,
  type TaskPluginContext,
  type TaskPluginManifest,
  type z,
} from "@snappy/sdk/server";

import { picks, plan, study } from "./Manifests";

type Playbook = {
  instructions: string;
  kind: `cards` | `checklist` | `lesson`;
  manifest: TaskPluginManifest;
  schema: z.ZodType<Result>;
};

type Result = { summary: string; title: string };

const copy = { en: `Preparing your result`, ru: `Готовлю результат` };

const run = async (context: TaskPluginContext, playbook: Playbook) => {
  const language = context.locale === `ru` ? copy.ru : copy.en;
  await context.setView({ kind: `progress`, title: language });

  const publisher = createResultPublisher(context, {
    description: `Publish the finished result to the task board and detail view.`,
    kind: playbook.kind,
    schema: playbook.schema,
  });

  const assistant = createAssistantTools(context);

  const result = await context.runAgent({
    maxRounds: 8,
    systemPrompt: [
      [`role`, playbook.instructions],
      [
        `output`,
        `When revising, read the previous result if available. Do not generate images unless explicitly requested. Write the result in the user's language. Publish it through result_publish. Use plain text in each field, with no Markdown. Give a brief acknowledgment after publishing.`,
      ],
    ],
    tools: { result: { publish: publisher.tool }, task: assistant },
  });
  if (!result.stopped) {
    await context.setView(publisher.view() ?? { kind: `text`, text: result.answer });
  }
};

const definePlaybook = (playbook: Playbook) =>
  defineServerPlugin({
    acceptsDelegation: `specialist`,
    manifest: playbook.manifest,
    run: async context => run(context, playbook),
  });

export const picksServer = definePlaybook({
  instructions: `Create a shortlist with distinct options, why each fits, and important trade-offs. Add concise facts and tags that help compare: for films and series include release year, runtime and genres when known; for books author and genre; for places location; for products the specifications that matter. If the user wants usable recipes, include quantities and ordered cooking instructions as separate sections in each card. Use web search for ratings or time-sensitive facts. Publish a rating only if search confirms the value, scale, source and URL. Only attach links returned by search. Omit unknown metadata and never invent availability, prices or ratings.`,
  kind: `cards`,
  manifest: picks,
  schema: shortlist,
});

export const studyServer = definePlaybook({
  instructions: `Teach the requested topic at the user's level with concrete examples. Include a short quiz. Each question must have three distinct options, one correct zero-based index (0, 1 or 2), and an explanation. The quiz explanation is shown after answering.`,
  kind: `lesson`,
  manifest: study,
  schema: lesson,
});

export const planServer = definePlaybook({
  instructions: `Make a realistic plan with stages and a checklist of verifiable actions. Delegate only independent work when useful. Verify and incorporate its result. No bookings, purchases, or external actions.`,
  kind: `checklist`,
  manifest: plan,
  schema: checklist,
});
