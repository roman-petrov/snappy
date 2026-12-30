import { Speech, type SpeechRecognizerOptions, type SpeechRecognizerStop } from "@snappy/browser";
import { useRef, useState } from "react";

import { useUnmount } from "./useUnmount";

export const useSpeechRecognition = () => {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const stopRef = useRef<SpeechRecognizerStop | undefined>(undefined);
  const speechSupported = Speech.recognize !== undefined;
  const session = useRef<symbol | undefined>(undefined);

  const stop = async () => {
    const stopCurrent = stopRef.current;
    if (stopCurrent === undefined) {
      return;
    }
    const id = session.current;
    stopRef.current = undefined;
    try {
      await stopCurrent();
    } catch {
      if (session.current === id) {
        setError(`failed`);
      }
    } finally {
      if (session.current === id) {
        session.current = undefined;
        setListening(false);
      }
    }
  };

  const start = (options: SpeechRecognizerOptions) => {
    const { recognize } = Speech;
    if (recognize === undefined || session.current !== undefined) {
      return false;
    }
    const id = Symbol(`speech`);
    session.current = id;
    const finish = () => {
      if (session.current !== id) {
        return false;
      }
      session.current = undefined;
      stopRef.current = undefined;
      setListening(false);

      return true;
    };

    const fail = (code: string) => {
      if (finish() && code !== `aborted`) {
        setError(code);
        options.onError?.(code);
      }
    };
    setError(undefined);
    setListening(true);
    let end: SpeechRecognizerStop;
    try {
      end = recognize({
        lang: options.lang,
        onEnd: () => {
          if (finish()) {
            options.onEnd?.();
          }
        },
        onError: fail,
        onText: value => {
          if (session.current === id) {
            options.onText(value);
          }
        },
      });
    } catch {
      fail(`failed`);

      return false;
    }
    if (session.current !== id) {
      return false;
    }
    stopRef.current = end;

    return true;
  };

  useUnmount(() => {
    setListening(false);
    session.current = undefined;
    void stop();
  });

  return { error, listening, speechSupported, start, stop };
};
