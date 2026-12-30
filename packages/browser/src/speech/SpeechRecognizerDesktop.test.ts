/* eslint-disable @typescript-eslint/no-unsafe-type-assertion */
import { describe, expect, it, vi } from "vitest";

import { SpeechRecognizerDesktop } from "./SpeechRecognizerDesktop";

describe(`SpeechRecognizerDesktop`, () => {
  it(`resolves stop after start fails`, async () => {
    const recognition = {
      addEventListener: vi.fn(),
      continuous: false,
      interimResults: false,
      lang: ``,
      start: vi.fn(() => {
        throw new Error(`failed`);
      }),
      stop: vi.fn(),
    };

    const onError = vi.fn();

    const stop = SpeechRecognizerDesktop(recognition as unknown as SpeechRecognition)({
      lang: `en`,
      onError,
      onText: vi.fn(),
    });

    await expect(stop()).resolves.toBeUndefined();
    expect(onError).toHaveBeenCalledWith(`failed`);
    expect(recognition.stop).not.toHaveBeenCalled();
  });
});
