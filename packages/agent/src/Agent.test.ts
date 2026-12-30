/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import type { AiChatCompletionSession, AiChatModel } from "@snappy/ai";

import { describe, expect, it, vi } from "vitest";

import { Agent } from "./Agent";

const chatModel = (session: AiChatCompletionSession): AiChatModel =>
  ({
    capabilities: { input: [`text`], output: [`text`] },
    completions: vi.fn(() => session),
    name: `chat`,
  }) as unknown as AiChatModel;

const sessionOf = (cost: number): AiChatCompletionSession => ({
  assistant: async () => {
    await Promise.resolve();

    return { content: `ok`, role: `assistant` };
  },
  chatText: async function* chatText() {
    yield await Promise.resolve(`ok`);
  },
  cost: async () => {
    await Promise.resolve();

    return cost;
  },
  messages: async () => {
    await Promise.resolve();

    return [{ content: `ok`, role: `assistant` }];
  },
  reasoningText: async function* reasoningText() {
    yield await Promise.resolve(``);
  },
  stream: async function* stream() {
    yield await Promise.resolve({
      stream: (async function* text() {
        yield await Promise.resolve(`ok`);
      })(),
      type: `chat`,
    });
  },
});

describe(`start`, () => {
  it(`passes reasoningEffort and reports cost`, async () => {
    const session = sessionOf(42);
    const model = chatModel(session);
    const onCost = vi.fn();

    const agent = Agent({
      chatModel: model,
      locale: `en`,
      maxRounds: 1,
      onCost,
      reasoningEffort: `low`,
      systemPrompt: [[`role`, `sys`]],
      tools: () => ({}),
    });

    const run = agent.start([{ content: `hi`, role: `user` }], {
      chatStream: async stream => {
        for await (const chunk of stream) {
          await Promise.resolve(chunk);
        }
      },
      reasoningStream: async stream => {
        for await (const chunk of stream) {
          await Promise.resolve(chunk);
        }
      },
      thinking: (_label, done) => {
        done.resolve({ label: `done` });
      },
      tool: () => undefined,
    });

    await expect(run.done).resolves.toMatchObject({ reason: `success` });
    expect(model.completions).toHaveBeenCalledWith(expect.objectContaining({ reasoningEffort: `low` }));
    expect(onCost).toHaveBeenCalledWith(42);
  });
});
