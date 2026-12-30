import type { useInputState } from "./Input.state";

import styles from "./Input.module.scss";

export type InputViewProps = ReturnType<typeof useInputState>;

export const InputView = ({
  autoComplete,
  disabled,
  handleKey,
  id,
  inputMode,
  invalid,
  label,
  onBlur,
  onChange,
  overlay,
  placeholder,
  suffix,
  type = `text`,
  value,
}: InputViewProps) => {
  const inputElement = (
    <input
      aria-invalid={invalid || undefined}
      autoComplete={autoComplete}
      className={styles.control}
      disabled={disabled}
      id={id}
      inputMode={inputMode}
      onBlur={onBlur}
      onChange={event => onChange?.(event.target.value)}
      onKeyDown={handleKey}
      placeholder={placeholder}
      type={type}
      value={value}
    />
  );

  const field = (
    <div className={styles.field}>
      {inputElement}
      {overlay}
    </div>
  );

  return (
    <div className={styles.root} data-disabled={disabled || undefined}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.surface} data-invalid={invalid || undefined}>
        <div className={styles.slot}>
          {suffix === undefined ? (
            field
          ) : (
            <div className={styles.row}>
              {field}
              <div className={styles.suffix}>{suffix}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
