/* eslint-disable functional/no-expression-statements */
/* eslint-disable no-void */
import { Input, Tap } from "@snappy/ui";
import { Send } from "lucide-react";

import type { useQuestionCardState } from "./QuestionCard.state";

import { tUi, workspaceCopy } from "../../../locales/WorkspaceLocale";
import styles from "../pages/TaskPage.module.scss";

export type QuestionCardViewProps = ReturnType<typeof useQuestionCardState>;

const accessAnswers = [
  { answer: `Разрешить один раз`, label: `allowOnce` },
  { answer: `На проект`, label: `forProject` },
  { answer: `Отклонить`, label: `reject` },
] as const;

export const QuestionCardView = ({
  access,
  answer,
  busy,
  consequence,
  error,
  options,
  question,
  setValue,
  source,
  value,
}: QuestionCardViewProps) => (
  <form
    aria-busy={busy}
    aria-label={question}
    className={styles.questionCard}
    onSubmit={event => {
      event.preventDefault();
      void answer(value);
    }}
  >
    <span className={styles.questionLabel}>{tUi(`answerQuestion`)}</span>
    {workspaceCopy(source) === tUi(`yourAnswerNeeded`) ||
    workspaceCopy(source) === tUi(`answerQuestion`) ? undefined : (
      <span className={styles.questionSource}>{workspaceCopy(source)}</span>
    )}
    <span className={styles.questionText}>{question}</span>
    <span className={styles.questionConsequence}>{consequence}</span>
    {access ? (
      <div className={styles.accessRow}>
        {accessAnswers.map(({ answer: response, label }) => (
          <button
            className={styles.accessButton}
            data-deny={label === `reject` ? `true` : undefined}
            disabled={busy}
            key={label}
            onClick={() => void answer(response)}
            type="button"
          >
            {tUi(label)}
          </button>
        ))}
      </div>
    ) : options.length > 0 ? (
      <div className={styles.questionOptions}>
        {options.map(option => (
          <Tap cn={styles.option} disabled={busy} key={option} onClick={() => void answer(option)}>
            {option}
          </Tap>
        ))}
      </div>
    ) : undefined}
    {error === undefined ? undefined : (
      <span className={styles.questionError} role="alert">
        {workspaceCopy(error)}
      </span>
    )}
    {access ? undefined : (
      <div className={styles.questionForm}>
        <div className={styles.questionInput}>
          <Input
            disabled={busy}
            label={tUi(`answer`)}
            onChange={setValue}
            placeholder={tUi(`answerPlaceholder`)}
            value={value}
          />
        </div>
        <Tap cn={styles.questionSubmit} disabled={value.trim() === `` || busy} submit>
          <Send aria-hidden size={15} />
          <span>{tUi(`reply`)}</span>
        </Tap>
      </div>
    )}
  </form>
);
