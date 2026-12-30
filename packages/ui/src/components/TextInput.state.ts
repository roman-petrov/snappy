import { Mic } from "lucide-react";
import { useRef, useState } from "react";

import type { IconButtonProps } from "./IconButton";
import type { TextAreaProps } from "./TextArea";
import type { TextInputProps } from "./TextInput";

import { Language } from "../core";
import { useIsMobile, useSpeechRecognition } from "../hooks";

export const useTextInputState = ({
  afterMic,
  glass = false,
  maxLines: maxLinesProp,
  micTag,
  onChange,
  ...textAreaRest
}: TextInputProps) => {
  const { error, listening, speechSupported, start, stop } = useSpeechRecognition();
  const isMobile = useIsMobile();
  const maxLines = maxLinesProp ?? (isMobile ? 4 : 8);
  const [focused, setFocused] = useState(false);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);

  const toggleRecording = () => {
    if (listening) {
      void stop();

      return;
    }

    if (onChange !== undefined) {
      start({ lang: Language.locale(), onText: onChange });
    }
  };

  const setInputBlurred = () => setFocused(false);
  const setInputFocused = () => setFocused(true);
  const active = focused || listening;

  const speechErrorKey =
    error === undefined
      ? undefined
      : error === `not-allowed` || error === `service-not-allowed`
        ? (`textInput.voiceDenied` as const)
        : error === `audio-capture`
          ? (`textInput.voiceMicUnavailable` as const)
          : error === `no-speech`
            ? (`textInput.voiceNoSpeech` as const)
            : error === `network`
              ? (`textInput.voiceNetwork` as const)
              : (`textInput.voiceFailed` as const);

  const textArea: TextAreaProps = {
    ...textAreaRest,
    collapsed: !active,
    maxLines,
    onBlur: setInputBlurred,
    onChange,
    onFocus: setInputFocused,
    readOnly: listening,
    ref: textAreaRef,
  };

  const micButton: Omit<IconButtonProps, `tip`> = {
    color: listening ? `error` : undefined,
    disabled: textAreaRest.disabled === true || !speechSupported,
    icon: Mic,
    keepFocus: true,
    onClick: toggleRecording,
    tag: micTag,
  };

  return { afterMic, glass, listening, micButton, speechErrorKey, speechSupported, textArea };
};
