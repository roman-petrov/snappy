/* eslint-disable @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unnecessary-condition, functional/immutable-data, functional/no-expression-statements, react/no-object-type-as-default-prop */
import { Chip, Icon, IconButton, Spinner, TextInput } from "@snappy/ui";
import { Paperclip, Send, X } from "lucide-react";
import { useRef } from "react";

import type { StudioAttachment } from "../core/types";

import styles from "./StudioComposer.module.scss";

export type StudioComposerProps = {
  attachments?: readonly StudioAttachment[];
  busy?: boolean;
  disabled?: boolean;
  hint?: string;
  maxLines?: number;
  onChange: (value: string) => void;
  onFilesPicked: (files: File[]) => void;
  onRemoveAttachment?: (id: string) => void;
  onSend: () => void;
  placeholder?: string;
  value: string;
};

export const StudioComposer = ({
  attachments = [],
  busy = false,
  disabled = false,
  hint = `Фото, CSV или текст — можно прикрепить`,
  maxLines = 5,
  onChange,
  onFilesPicked,
  onRemoveAttachment,
  onSend,
  placeholder = `Опишите задачу…`,
  value,
}: StudioComposerProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const blocked = disabled || busy;
  const canSend = !blocked && (value.trim() !== `` || attachments.length > 0);

  return (
    <div className={styles.root}>
      <input
        accept="image/*, .csv, .tsv, .txt, .md, .json"
        aria-label="Прикрепить файл к задаче"
        className={styles.visuallyHidden}
        multiple
        onChange={event => {
          const picked = [...(event.target.files ?? [])];
          event.target.value = ``;
          if (picked.length > 0) {
            onFilesPicked(picked);
          }
        }}
        ref={fileInputRef}
        tabIndex={-1}
        type="file"
      />
      {attachments.length > 0 && (
        <div className={styles.files}>
          {attachments.map(file => (
            <span className={styles.file} key={file.id}>
              {file.kind === `image` && file.dataUrl !== undefined ? (
                <img alt="" className={styles.thumb} src={file.dataUrl} />
              ) : (
                <span className={styles.fileEmoji}>📄</span>
              )}
              <span className={styles.fileName}>{file.name}</span>
              {onRemoveAttachment === undefined ? undefined : (
                <span className={styles.remove}>
                  <IconButton
                    disabled={busy}
                    icon={X}
                    onClick={() => onRemoveAttachment(file.id)}
                    tip={`Убрать ${file.name}`}
                  />
                </span>
              )}
            </span>
          ))}
        </div>
      )}
      <TextInput
        afterMic={{
          color: canSend ? `primary` : undefined,
          disabled: !canSend,
          icon: Send,
          onClick: () => {
            if (canSend) {
              onSend();
            }
          },
          tip: busy ? `Собираю результат…` : `Отправить`,
        }}
        disabled={blocked}
        glass
        maxLines={maxLines}
        onChange={onChange}
        placeholder={placeholder}
        value={value}
      />
      <div className={styles.toolbar}>
        <div className={styles.tools}>
          <Chip
            color="soft"
            disabled={blocked}
            left={<Icon icon={Paperclip} size="sm" />}
            onClick={() => fileInputRef.current?.click()}
            text="Файл"
            tip="Прикрепить изображение или таблицу"
          />
          {busy ? (
            <span className={styles.status}>
              <Spinner size="sm" />
              <span>Собираю результат…</span>
            </span>
          ) : (
            <span className={styles.hint}>{hint}</span>
          )}
        </div>
      </div>
    </div>
  );
};
