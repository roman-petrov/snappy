/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable functional/no-try-statements */
import { Timer } from "@snappy/core";

import type { SpeechRecognizer } from "./Types";

export const SpeechRecognizerMobile: SpeechRecognizer = recognition => options => {
  let accumulatedFinals = ``;
  let lastInterim = ``;
  let previousResultWasFinalOnly = false;
  let stopRequested = false;
  let running = false;
  let starting = false;
  let failed = false;
  const pending: { promise?: Promise<void>; resolve?: () => void } = {};

  const concatTranscripts = (...parts: string[]) =>
    parts
      .map(part => part.trim())
      .filter(Boolean)
      .join(` `);

  const mergeOverlap = (base: string, extra: string) => {
    if (base === `` || extra === ``) {
      return concatTranscripts(base, extra);
    }
    const normalizedBase = base.toLowerCase();
    const normalizedExtra = extra.toLowerCase();
    const maxOverlap = Math.min(normalizedBase.length, normalizedExtra.length);
    for (let size = maxOverlap; size > 0; size--) {
      if (normalizedBase.slice(-size) === normalizedExtra.slice(0, size)) {
        return `${base}${extra.slice(size)}`.trim();
      }
    }

    return concatTranscripts(base, extra);
  };

  const begin = () => {
    previousResultWasFinalOnly = false;
    starting = true;
    try {
      recognition.start();
    } catch {
      starting = false;
      failed = true;
      options.onError?.(`failed`);
    }
  };

  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = options.lang === `ru` ? `ru-RU` : `en-US`;
  recognition.addEventListener(`result`, event => {
    const currentIndex = event.resultIndex;
    let interim = ``;
    let finalChunk = ``;
    for (let index = currentIndex; index < event.results.length; index++) {
      const item = event.results[index];
      const piece = item?.[0]?.transcript ?? ``;
      const confidence = item?.[0]?.confidence ?? 0;
      if (item?.isFinal === true && confidence > 0) {
        finalChunk = concatTranscripts(finalChunk, piece);
      } else {
        interim = concatTranscripts(interim, piece);
      }
    }
    if (interim === `` && finalChunk !== ``) {
      if (previousResultWasFinalOnly) {
        return;
      }
      previousResultWasFinalOnly = true;
    } else {
      previousResultWasFinalOnly = false;
    }
    accumulatedFinals = concatTranscripts(accumulatedFinals, finalChunk);
    lastInterim = interim;
    options.onText(concatTranscripts(accumulatedFinals, interim));
  });
  recognition.addEventListener(`start`, () => {
    starting = false;
    running = true;
    if (stopRequested) {
      recognition.stop();
    }
  });
  recognition.addEventListener(`error`, event => {
    failed = true;
    options.onError?.(event.error);
  });
  recognition.addEventListener(`end`, () => {
    starting = false;
    running = false;
    if (failed || stopRequested) {
      options.onEnd?.();
      pending.resolve?.();

      return;
    }
    if (lastInterim !== ``) {
      accumulatedFinals = mergeOverlap(accumulatedFinals, lastInterim);
      lastInterim = ``;
      options.onText(accumulatedFinals);
    }
    Timer.timeout(() => {
      if (!running && !starting && !stopRequested && !failed) {
        begin();
      }
    });
  });
  begin();

  return async () => {
    if (pending.promise !== undefined) {
      return pending.promise;
    }
    stopRequested = true;
    if (!running && !starting) {
      return;
    }
    pending.promise = new Promise(resolve => {
      pending.resolve = resolve;
      if (running) {
        recognition.stop();
      }
    });

    return pending.promise;
  };
};
