import { type TaskPluginAgentInput, type TaskPluginContext, type TaskView, z } from "@snappy/sdk/server";
import { describe, expect, it, vi } from "vitest";

import { picksServer, planServer, studyServer } from "./Server";

const shortlist = {
  items: [{ fit: `Quiet and close to transit.`, title: `Central library`, url: `https://example.com/library` }],
  summary: `A good place to read.`,
  title: `Reading spots`,
};

const lesson = {
  points: [`One out of two equally likely outcomes gives a probability of one half.`],
  questions: [
    {
      correct: 1,
      explanation: `The coin has two sides.`,
      options: [`One`, `Two`, `Three`],
      question: `How many sides?`,
    },
  ],
  summary: `An introduction to probability.`,
  title: `Probability`,
};

const plan = {
  groups: [{ items: [`Check the train times`, `Pack for rain`], title: `Before leaving` }],
  summary: `A weekend without a car.`,
  title: `Weekend plan`,
};

const setup = (payload?: unknown, stopped = false) => {
  const setView = vi.fn<(view: TaskView) => Promise<void>>().mockResolvedValue(undefined);

  const unavailable = (): never => {
    throw new Error(`Not available in the test`);
  };

  const runAgent = vi.fn(async (input: TaskPluginAgentInput) => {
    const tools = typeof input.tools === `function` ? input.tools() : input.tools;
    const publisher = tools?.[`result`]?.[`publish`];
    if (publisher !== undefined && payload !== undefined) {
      expect(z.toJSONSchema(publisher.inputSchema).type).toBe(`object`);
      const parsed = publisher.inputSchema.safeParse(payload);
      if (parsed.success) {
        await publisher.execute(parsed.data);
        await setView({ kind: `progress`, title: `Thinking` });
      }
    }

    return { answer: `A plain text result.`, messages: [], stopped };
  });

  const context: TaskPluginContext = {
    addArtifact: unavailable,
    addMessage: unavailable,
    askHuman: unavailable,
    chatModel: unavailable,
    delegate: unavailable,
    generateImage: unavailable,
    getTask: unavailable,
    locale: `en`,
    recordCost: unavailable,
    runAgent,
    setStatus: unavailable,
    setStep: unavailable,
    setSteps: unavailable,
    setView,
    taskId: `task`,
    userId: `user`,
    webSearch: unavailable,
  };

  return { context, runAgent, setView };
};

describe(`Playbook plugins`, () => {
  it.each([
    [picksServer, shortlist, `cards`],
    [studyServer, lesson, `lesson`],
    [planServer, plan, `checklist`],
  ] as const)(`publishes typed result data through the registered tool`, async (plugin, payload, kind) => {
    const { context, setView } = setup(payload);
    await plugin.run(context);

    expect(setView).toHaveBeenLastCalledWith({ data: payload, kind, text: payload.summary, title: payload.title });
  });

  it(`uses the plain answer when a published URL is unsafe`, async () => {
    const { context, setView } = setup({
      ...shortlist,
      items: [{ ...shortlist.items[0], url: [`javascript`, `alert(1)`].join(`:`) }],
    });
    await picksServer.run(context);

    expect(setView).toHaveBeenLastCalledWith({ kind: `text`, text: `A plain text result.` });
  });

  it(`does not write the plain answer after a stopped run`, async () => {
    const { context, setView } = setup(undefined, true);
    await studyServer.run(context);

    expect(setView).toHaveBeenCalledExactlyOnceWith({ kind: `progress`, title: `Preparing your result` });
  });

  it(`offers each specialty for delegation without intercepting compound requests`, () => {
    for (const server of [picksServer, studyServer, planServer]) {
      expect(server.acceptsDelegation).toBe(`specialist`);
      expect(server.match).toBeUndefined();
    }
  });
});
