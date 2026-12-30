import { Password } from "@snappy/core";
import { Language } from "@snappy/ui";
import { Check, KeyRound } from "lucide-react";

import styles from "./AuthForm.module.scss";

export type PasswordHintProps = { disabled: boolean; onGenerate: (value: string) => void; value: string };

export const PasswordHint = ({ disabled, onGenerate, value }: PasswordHintProps) => {
  const valid = Password.valid(value);
  const english = Language.locale() === `en`;

  return (
    <div aria-live="polite" className={styles.hint}>
      {value.length === 0 ? (
        <button
          className={styles.generate}
          disabled={disabled}
          onClick={() => onGenerate(Password.generate())}
          type="button"
        >
          <KeyRound aria-hidden size={14} />
          {english ? `Generate a password` : `Сгенерировать пароль`}
        </button>
      ) : valid ? (
        <>
          <Check aria-hidden size={16} />
          {english ? `Password accepted` : `Пароль подходит`}
        </>
      ) : english ? (
        `Use at least 8 characters. Try letters and numbers.`
      ) : (
        `От 8 символов. Попробуйте латинские буквы и цифры.`
      )}
    </div>
  );
};
