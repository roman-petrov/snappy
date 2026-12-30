/* @vitest-environment node */
import { describe, expect, it, vi } from "vitest";

import { AiChat } from "./AiChat";
import { AiModelDeepseekV41Flash1214 } from "./models";

const { completion } = AiChat;
const http = { apiKey: `test`, baseUrl: `https://example.test` };

describe(`completion`, () => {
  it.each([`offline`, `ai_cost_missing`])(`rejects both session promises on %s`, async message => {
    const body = [`data: {"choices":[{"delta":{"content":"Hi"},"finish_reason":"stop"}]}`, `data: [DONE]`, ``].join(
      `\n`,
    );

    const fetch = vi.fn<() => Promise<Response>>();
    if (message === `offline`) {
      fetch.mockRejectedValue(new Error(message));
    } else {
      fetch.mockResolvedValue(new Response(body, { headers: { "Content-Type": `text/event-stream` } }));
    }
    vi.stubGlobal(`fetch`, fetch);
    const session = completion(http, AiModelDeepseekV41Flash1214, { prompt: `hello` });

    try {
      await expect(session.assistant()).rejects.toThrow(message);
      await expect(session.cost()).rejects.toThrow(message);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
