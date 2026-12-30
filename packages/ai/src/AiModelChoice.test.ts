/* @vitest-environment node */
import { describe, expect, it } from "vitest";

import { AiModels } from "./AiModel";
import { AiModelChoice } from "./AiModelChoice";

const { defaultEnabled, entry, resolve } = AiModelChoice;

describe(`defaultEnabled`, () => {
  it(`enables speech models even when the catalog has no cost`, () => {
    const enabled = defaultEnabled();

    expect(enabled.speechRecognition.length).toBeGreaterThan(0);
    expect(enabled.speechRecognition).toContain(AiModels.fallback.speechRecognition.name);
  });
});

describe(`resolve`, () => {
  it(`picks the cheap chat and image fallbacks`, () => {
    const enabled = defaultEnabled();

    expect(resolve({ enabled, purpose: `chat` })).toBe(`deepseek-v4.1-flash-1214`);
    expect(resolve({ enabled, purpose: `image` })).toBe(`gpt-image-2.6-flare`);
  });

  it(`keeps the catalog web-search fallback and picks a cheap enabled model`, () => {
    const enabled = defaultEnabled();

    expect(AiModels.fallback.webSearch.name).toBe(`gemini-helium`);
    expect(enabled.webSearch).toContain(`claude-haiku-5.5`);
    expect(enabled.webSearch).toContain(`gpt-6-luna`);
    expect(enabled.webSearch).not.toContain(`gemini-helium`);
    expect(resolve({ enabled, purpose: `webSearch` })).toBe(`claude-haiku-5.5`);
  });

  it(`honors an enabled web-search preference over the cheap default`, () => {
    const enabled = defaultEnabled();

    expect(resolve({ enabled, preference: `gpt-6-luna`, purpose: `webSearch` })).toBe(`gpt-6-luna`);
    expect(resolve({ enabled, preference: `gemini-helium`, purpose: `webSearch` })).toBe(`claude-haiku-5.5`);
  });

  it(`resolves speech recognition to the catalog fallback`, () => {
    const enabled = defaultEnabled();

    expect(resolve({ enabled, purpose: `speechRecognition` })).toBe(`gpt-4o-mini-transcribe`);
  });

  it(`does not pick a medium vision fallback while a cheap vision model is enabled`, () => {
    const enabled = defaultEnabled();

    expect(
      resolve({ enabled: { ...enabled, vision: [...enabled.vision, `gemini-helium`] }, purpose: `vision` }),
    ).not.toBe(`gemini-helium`);
  });

  it(`keeps an enabled expensive model when no cheap model is open`, () => {
    const enabled = {
      chat: [`claude-opus-5.6`],
      image: [`flux-3-image`],
      speechRecognition: [`gpt-4o-transcribe`],
      vision: [`gemini-helium`],
      webSearch: [`gemini-helium`],
    };

    expect(resolve({ enabled, purpose: `chat` })).toBe(`claude-opus-5.6`);
    expect(resolve({ enabled, purpose: `image` })).toBe(`flux-3-image`);
    expect(resolve({ enabled, purpose: `speechRecognition` })).toBe(`gpt-4o-transcribe`);
    expect(resolve({ enabled, purpose: `vision` })).toBe(`gemini-helium`);
    expect(resolve({ enabled, purpose: `webSearch` })).toBe(`gemini-helium`);
  });
});

describe(`entry`, () => {
  it(`treats an empty preference as missing`, () => {
    const enabled = defaultEnabled();

    expect(entry({ enabled, preference: ``, purpose: `chat` })).toStrictEqual(entry({ enabled, purpose: `chat` }));
  });
});
