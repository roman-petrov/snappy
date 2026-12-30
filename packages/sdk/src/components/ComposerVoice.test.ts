import { $locale } from "@snappy/ui";
import { describe, expect, it } from "vitest";

import { inRussianLocale } from "../test/RussianLocale";
import { composerCommand, joinSpeechDraft, speechErrorText } from "./ComposerVoice";

describe(`composerCommand`, () => {
  it(`treats stop phrases as control commands`, () =>
    inRussianLocale($locale, () => {
      expect(composerCommand(`Стоп.`)).toBe(`stop`);
      expect(composerCommand(`stop`)).toBe(`stop`);
    }));

  it(`treats confirm phrases as control commands`, () =>
    inRussianLocale($locale, () => {
      expect(composerCommand(`подтверждаю`)).toBe(`confirm`);
      expect(composerCommand(`ответ да`)).toBe(`confirm`);
    }));

  it(`leaves ordinary task text alone`, () =>
    inRussianLocale($locale, () => {
      expect(composerCommand(`остановись и опиши баг`)).toBeUndefined();
      expect(composerCommand(`да, сделай лендинг`)).toBeUndefined();
    }));
});

describe(`joinSpeechDraft`, () => {
  it(`keeps the typed prefix in front of speech`, () =>
    inRussianLocale($locale, () => {
      expect(joinSpeechDraft(`Собери отчёт`, `по продажам`)).toBe(`Собери отчёт по продажам`);
    }));
});

describe(`speechErrorText`, () => {
  it(`explains a denied microphone`, () =>
    inRussianLocale($locale, () => {
      expect(speechErrorText(`not-allowed`)).toBe(`Нет доступа к микрофону`);
    }));
});
