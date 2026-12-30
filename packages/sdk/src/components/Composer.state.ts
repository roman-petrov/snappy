/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-try-statements */
/* eslint-disable no-void */
/* eslint-disable unicorn/try-complexity */
import type { TaskAttachment } from "@snappy/tasks";

import { Language, useSpeechRecognition } from "@snappy/ui";
import {
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type PointerEvent,
  type SubmitEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import type { ComposerProps } from "./Composer";
import type { composerLabels } from "./Composer.labels";

import { maxFiles, readAttachment } from "./ComposerAttachments";
import { composerCommand, joinSpeechDraft, speechErrorText } from "./ComposerVoice";

const holdMs = 280;

const isImeEvent = (event: KeyboardEvent<HTMLTextAreaElement>, composing: boolean) =>
  composing || event.nativeEvent.isComposing;

export const useComposerState = (
  labels: ReturnType<typeof composerLabels>,
  {
    autoFocus = false,
    busy = false,
    canStop = true,
    controls,
    disabled = false,
    draft,
    extra,
    hint,
    model,
    modelsPanel,
    onDraftChange,
    onModelChange,
    onSend,
    onStop,
    placeholder = labels.describeTask,
    sendBlocked = false,
    showStopButton = true,
    toolbar,
  }: ComposerProps,
) => {
  const fieldId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const composingRef = useRef(false);
  const draftRef = useRef(draft);
  const transcript = useRef(``);
  const finishing = useRef(false);
  const speechPrefixRef = useRef(``);
  const holdStartedAtRef = useRef(0);
  const skipMicClickRef = useRef(false);
  const sendLockRef = useRef(false);
  draftRef.current = draft;
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);
  const [notice, setNotice] = useState<string | undefined>(undefined);
  const [dragging, setDragging] = useState(false);
  const [reading, setReading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [modelsBusy, setModelsBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const { error: speechError, listening, speechSupported, start, stop } = useSpeechRecognition();
  const modelValue = model ?? modelsPanel?.models?.chat ?? ``;

  const panel =
    modelsPanel ??
    (onModelChange === undefined
      ? undefined
      : {
          models: { chat: modelValue },
          onModelChange: (_purpose, id) => {
            onModelChange(id);

            return true;
          },
        });

  const working = canStop && onStop !== undefined;
  const sending = submitting || (busy && !working);

  const canSend =
    (draft.trim() !== `` || attachments.length > 0) &&
    !disabled &&
    !sendBlocked &&
    !sending &&
    !listening &&
    !modelsBusy &&
    !reading;

  const showStop = working && showStopButton;
  const confirmNotice = labels.confirmQuestion;

  const statusHint =
    hint ??
    (disabled ? labels.cannotSend : sending ? labels.sending : busy && working ? labels.clarifyOrStop : undefined);

  const sendTitle =
    !canSend && draft.trim() === `` && attachments.length === 0
      ? labels.describeFirst
      : working
        ? labels.clarifyEnter
        : labels.sendEnter;

  useEffect(() => {
    if (!autoFocus) {
      return;
    }
    const active = document.activeElement;
    if (
      active instanceof HTMLElement &&
      active !== textareaRef.current &&
      (active.tagName === `INPUT` || active.tagName === `TEXTAREA` || active.isContentEditable)
    ) {
      return;
    }
    textareaRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const element = textareaRef.current;
    if (
      element === null ||
      (typeof CSS !== `undefined` && typeof CSS.supports === `function` && CSS.supports(`field-sizing`, `content`))
    ) {
      return;
    }
    element.style.height = `auto`;
    element.style.overflowY = `hidden`;
    const contentHeight = element.scrollHeight;
    element.style.height = `${Math.min(contentHeight, 156)}px`;
    element.style.overflowY = `auto`;
  }, [draft, listening]);

  useEffect(() => {
    if (!listening) {
      setRecordSeconds(0);

      return undefined;
    }
    const started = Date.now();

    const timer = window.setInterval(() => {
      setRecordSeconds(Math.floor((Date.now() - started) / 1000));
    }, 250);

    return () => window.clearInterval(timer);
  }, [listening]);

  const focusInput = () => {
    textareaRef.current?.focus();
  };

  const cancelSpeech = async () => {
    if (!listening || finishing.current) {
      return;
    }
    finishing.current = true;
    await stop().finally(() => {
      finishing.current = false;
    });
    onDraftChange(speechPrefixRef.current);
    setNotice(undefined);
    focusInput();
  };

  const finishSpeech = async () => {
    if (!listening || finishing.current) {
      return;
    }
    finishing.current = true;
    await stop().finally(() => {
      finishing.current = false;
    });
    const command = composerCommand(transcript.current);
    if (command !== undefined) {
      onDraftChange(speechPrefixRef.current);
      if (command === `stop`) {
        onStop?.();
      } else {
        setNotice(confirmNotice);
      }
      focusInput();

      return;
    }
    focusInput();
  };

  const addFiles = async (files: readonly File[]) => {
    if (files.length === 0 || disabled || reading || sending) {
      return;
    }
    const free = Math.max(0, maxFiles - attachments.length);
    const accepted = files.slice(0, free);
    const skipped = files.length > free ? labels.filesMax : ``;
    setReading(true);
    const results = await Promise.all(accepted.map(readAttachment)).finally(() => setReading(false));
    const next = results.flatMap(result => (result.attachment === undefined ? [] : [result.attachment]));
    const errors = results.flatMap(result => (result.error === undefined ? [] : [result.error]));
    if (next.length > 0) {
      setAttachments(current => [...current, ...next].slice(0, maxFiles));
    }
    setNotice(errors.length > 0 ? `${skipped}${errors.join(`; `)}` : skipped === `` ? undefined : skipped.trim());
  };

  const completeSend = async (text: string) => {
    try {
      if (listening) {
        await finishSpeech();

        return;
      }
      const value = text;
      const command = composerCommand(value);
      if (command !== undefined && attachments.length === 0) {
        if (command === `stop`) {
          onStop?.();
          onDraftChange(``);
        } else {
          setNotice(confirmNotice);
        }
        focusInput();

        return;
      }
      const ready = (value.trim() !== `` || attachments.length > 0) && !sending;
      if (!ready && !sendBlocked) {
        setNotice(labels.describeFirst);
        focusInput();
      }
      if (sendBlocked || !ready) {
        return;
      }
      setSubmitting(true);
      setNotice(undefined);
      try {
        const ok = await onSend({ attachments, model: modelValue === `` ? undefined : modelValue });
        if (ok) {
          setAttachments([]);
        } else if (hint === undefined) {
          setNotice(labels.sendFailed);
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : labels.sendFailed);
      } finally {
        setSubmitting(false);
        focusInput();
      }
    } finally {
      sendLockRef.current = false;
    }
  };

  const send = (text = draft) => {
    if (disabled || sending || reading || modelsBusy || sendLockRef.current) {
      return;
    }
    sendLockRef.current = true;
    void completeSend(text);
  };

  const beginSpeech = () => {
    if (!speechSupported || disabled || listening || sending) {
      if (!speechSupported) {
        setNotice(labels.voiceUnavailable);
      }

      return;
    }
    transcript.current = ``;
    speechPrefixRef.current = draftRef.current;
    setNotice(undefined);
    start({
      lang: Language.locale(),
      onError: code => {
        setNotice(speechErrorText(code));
        onDraftChange(speechPrefixRef.current);
      },
      onText: spoken => {
        transcript.current = spoken;
        onDraftChange(joinSpeechDraft(speechPrefixRef.current, spoken));
      },
    });
  };

  const toggleSpeech = () => {
    if (listening) {
      void finishSpeech();

      return;
    }
    beginSpeech();
  };

  const dragLeave = (event: DragEvent<HTMLDivElement>) => {
    const related = event.relatedTarget;
    if (!(related instanceof Node) || !event.currentTarget.contains(related)) {
      setDragging(false);
    }
  };

  const dragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(!disabled && !sending && event.dataTransfer.types.includes(`Files`));
  };

  const dropFiles = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void addFiles([...event.dataTransfer.files]);
  };

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    send();
  };

  const attachSelectedFiles = (event: ChangeEvent<HTMLInputElement>) => {
    void addFiles([...(event.target.files ?? [])]);
    event.target.value = ``;
  };

  const endComposition = () => {
    composingRef.current = false;
  };

  const startComposition = () => {
    composingRef.current = true;
  };

  const handleDraftKey = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === `Escape`) {
      if (listening) {
        event.preventDefault();
        void cancelSpeech();
      }

      return;
    }
    if (event.key === `Enter` && !event.shiftKey && !isImeEvent(event, composingRef.current)) {
      event.preventDefault();
      send();
    }
  };

  const pasteFiles = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = [...event.clipboardData.files];
    if (files.length > 0) {
      event.preventDefault();
      void addFiles(files);
    }
  };

  const cancelHold = () => {
    if (skipMicClickRef.current) {
      void cancelSpeech();
    }
    skipMicClickRef.current = false;
  };

  const startHold = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0 || disabled || !speechSupported) {
      return;
    }
    if (typeof event.currentTarget.setPointerCapture === `function`) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    holdStartedAtRef.current = Date.now();
    if (!listening) {
      skipMicClickRef.current = true;
      beginSpeech();
    }
  };

  const endHold = () => {
    const held = Date.now() - holdStartedAtRef.current >= holdMs;
    if (held && (listening || skipMicClickRef.current)) {
      skipMicClickRef.current = true;
      void finishSpeech();
    }
  };

  const toggleMic = () => {
    if (skipMicClickRef.current) {
      skipMicClickRef.current = false;

      return;
    }
    toggleSpeech();
  };

  const removeAttachment = (id: TaskAttachment[`id`]) => {
    setAttachments(current => current.filter(item => item.id !== id));
    setNotice(undefined);
  };

  return {
    attachDisabled: disabled || reading || sending || attachments.length >= maxFiles,
    attachments,
    attachSelectedFiles,
    cancelHold,
    canSend,
    changeDraft: (event: ChangeEvent<HTMLTextAreaElement>) => {
      if (notice === labels.describeFirst || notice === labels.sendFailed) {
        setNotice(undefined);
      }
      onDraftChange(event.target.value);
    },
    chooseFiles: () => fileInputRef.current?.click(),
    controls,
    disabled,
    discardSpeech: () => void cancelSpeech(),
    draft,
    draftPlaceholder: listening ? labels.listening : placeholder,
    dragging,
    dragLeave,
    dragOver,
    dropFiles,
    endComposition,
    endHold,
    extra,
    feedback:
      hint !== undefined && notice === labels.sendFailed
        ? undefined
        : (notice ?? (speechError === undefined ? undefined : speechErrorText(speechError))),
    fieldId,
    fileInputRef,
    handleDraftKey,
    listening,
    micLabel: listening ? labels.stopVoice : labels.voice,
    micTitle: speechSupported ? (listening ? labels.stopRecording : labels.voice) : labels.voiceUnavailable,
    onStop,
    panel,
    pasteFiles,
    reading,
    recordSeconds,
    recordTime: [Math.floor(recordSeconds / 60), recordSeconds % 60]
      .map(part => String(part).padStart(2, `0`))
      .join(`:`),
    removeAttachment,
    sending,
    sendLabel: working ? labels.clarify : labels.sendTask,
    sendTitle,
    setModelsBusy,
    settingsOpen,
    showStop,
    startComposition,
    startHold,
    statusHint,
    submit,
    textareaRef,
    toggleMic,
    toolbar,
    toggleSettings: () => setSettingsOpen(value => !value),
  };
};
