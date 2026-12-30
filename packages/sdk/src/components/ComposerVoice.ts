import { tUi } from "../Locales";

type ComposerCommand = `confirm` | `stop`;

const stopCommands = new Set([`stop`, `останови`, `остановить`, `стоп`]);
const confirmCommands = new Set([`confirm`, `ответ да`, `подтверждаю`]);

const normalizeCommand = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/(?<![!.?…])[!.?…]+$/u, ``)
    .replaceAll(/\s+/gu, ` `);

export const composerCommand = (text: string): ComposerCommand | undefined => {
  const value = normalizeCommand(text);
  if (stopCommands.has(value)) {
    return `stop`;
  }
  if (confirmCommands.has(value)) {
    return `confirm`;
  }

  return undefined;
};

export const speechErrorText = (code: string) => {
  if (code === `not-allowed` || code === `service-not-allowed`) {
    return tUi(`noMicAccess`);
  }
  if (code === `audio-capture`) {
    return tUi(`micUnavailable`);
  }
  if (code === `no-speech`) {
    return tUi(`noSpeech`);
  }
  if (code === `network`) {
    return tUi(`speechOffline`);
  }

  return tUi(`speechFailed`);
};

export const joinSpeechDraft = (prefix: string, spoken: string) => {
  const head = prefix.trimEnd();
  const tail = spoken.trim();
  if (head === ``) {
    return tail;
  }
  if (tail === ``) {
    return prefix;
  }

  return `${head} ${tail}`;
};
