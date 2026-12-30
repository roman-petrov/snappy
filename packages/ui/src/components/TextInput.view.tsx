import { _ } from "@snappy/core";

import type { useTextInputState } from "./TextInput.state";

import { $ } from "../$";
import { t } from "../locales";
import { Glass } from "./Glass";
import { IconButton } from "./IconButton";
import { Text } from "./Text";
import { TextArea } from "./TextArea";
import styles from "./TextInput.module.scss";

export type TextInputViewProps = ReturnType<typeof useTextInputState>;

export const TextInputView = ({
  afterMic,
  glass,
  listening,
  micButton,
  speechErrorKey,
  speechSupported,
  textArea,
}: TextInputViewProps) => (
  <div className={styles.wrap}>
    <div
      className={_.cn(styles.inputWrap, $.tap(`soft`), glass && styles.glass, listening && styles.inputWrapRecording)}
    >
      {glass ? <Glass cn={styles.glassFill} flat look="clear" /> : undefined}
      <div className={styles.textAreaWrap}>
        <TextArea {...textArea} />
      </div>
      <div className={styles.actionWrap}>
        <IconButton
          {...micButton}
          tip={
            speechSupported
              ? listening
                ? t(`textInput.voiceStop`)
                : t(`textInput.voiceStart`)
              : t(`textInput.voiceUnavailable`)
          }
        />
        {afterMic === undefined ? undefined : <IconButton {...afterMic} />}
      </div>
    </div>
    {speechErrorKey === undefined ? undefined : (
      <Text as="p" color="error" role="alert" text={t(speechErrorKey)} typography="caption" />
    )}
  </div>
);
