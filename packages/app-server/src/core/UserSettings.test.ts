import type { DbSettings } from "@snappy/db";

import { AiModelChoice } from "@snappy/ai";
import { describe, expect, it, vi } from "vitest";

import { AppLog } from "./AppLog";
import { Mock } from "./test/Mock";
import { UserSettings } from "./UserSettings";

const current = (): DbSettings => ({
  aiTunnelDirect: false,
  aiTunnelKey: ``,
  enabledModels: AiModelChoice.defaultEnabled(),
  enabledPlugins: [],
  llmChatModel: `deepseek-v4.1-flash-1214`,
  llmImageModel: `gpt-image-2.6-flare`,
  llmImageQuality: `low`,
  llmReasoningEffort: `high`,
  llmSpeechRecognitionModel: ``,
  llmVisionModel: `claude-haiku-5.5`,
  llmWebSearchModel: `claude-haiku-5.5`,
});

describe(`set`, () => {
  it(`rejects an unknown chat model`, async () => {
    const user = Mock.createDbUser();
    vi.mocked(user.settings.read).mockResolvedValue(current());
    const { rpc } = UserSettings(Mock.createDb());

    await expect(
      rpc.set.handle({
        auth: { dbUser: user, email: `alice@example.test`, log: AppLog() },
        ctx: { dbUser: user, email: `alice@example.test`, log: AppLog() },
        input: { llmChatModel: `missing-model` },
      }),
    ).rejects.toThrow(`unknown model`);
  });

  it(`leaves enabled models untouched when the user changes reasoning effort`, async () => {
    const user = Mock.createDbUser();
    const snapshot = current();
    vi.mocked(user.settings.read).mockResolvedValue(snapshot);
    vi.mocked(user.settings.update).mockImplementation(async value => {
      await Promise.resolve();

      return { ...snapshot, ...value, enabledModels: snapshot.enabledModels };
    });
    const { rpc } = UserSettings(Mock.createDb());

    await rpc.set.handle({
      auth: { dbUser: user, email: `alice@example.test`, log: AppLog() },
      ctx: { dbUser: user, email: `alice@example.test`, log: AppLog() },
      input: { llmReasoningEffort: `low` },
    });

    expect(user.settings.update).toHaveBeenCalledWith(expect.objectContaining({ llmReasoningEffort: `low` }));
    expect(vi.mocked(user.settings.update).mock.calls[0]?.[0].enabledModels).toBeUndefined();
  });
});
