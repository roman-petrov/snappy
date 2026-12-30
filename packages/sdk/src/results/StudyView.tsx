/* eslint-disable functional/no-expression-statements */
import type { z } from "zod";

import { Button, Tap } from "@snappy/ui";
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleHelp, RotateCcw, X } from "lucide-react";
import { useState } from "react";

import type { lesson } from "./Results";

import { tUi } from "./Locales";
import { ResultHeader } from "./ResultHeader";
import styles from "./ResultLayout.module.scss";
import { ResultProgress } from "./ResultProgress";

const letters = [`A`, `B`, `C`];

const Quiz = ({ questions }: Pick<z.infer<typeof lesson>, `questions`>) => {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const answered = Object.keys(answers).length;
  const correctCount = questions.filter((item, position) => answers[position] === item.correct).length;
  const current = questions[index];
  if (current === undefined) {
    return undefined;
  }
  const answer = answers[index];
  const correct = answer === current.correct;
  const FeedbackIcon = correct ? Check : X;

  const score =
    answered === questions.length ? tUi(`quizScore`, { correct: correctCount, total: questions.length }) : undefined;

  return (
    <section className={styles.practice}>
      <div className={styles.sectionTitle}>
        <CircleHelp aria-hidden size={19} />
        <h3>{tUi(`quiz`)}</h3>
      </div>
      <ResultProgress
        label={tUi(`quizPosition`, { current: index + 1, total: questions.length })}
        total={questions.length}
        value={answered}
      />
      <fieldset className={styles.question}>
        <legend aria-live="polite">{current.question}</legend>
        <div className={styles.options}>
          {current.options.map((option, position) => (
            <Tap
              ariaPressed={answer === position}
              cn={styles.option}
              key={option}
              onClick={() => setAnswers(previous => ({ ...previous, [index]: position }))}
            >
              <span aria-hidden className={styles.letter}>
                {letters[position]}
              </span>
              <span>{option}</span>
            </Tap>
          ))}
        </div>
        <div aria-live="polite">
          {answer === undefined ? undefined : (
            <p className={styles.feedback} data-correct={correct}>
              <FeedbackIcon aria-hidden size={18} />
              <span>
                <strong>{tUi(correct ? `correct` : `wrong`)}</strong>
                {` · `}
                {current.explanation}
              </span>
            </p>
          )}
        </div>
      </fieldset>
      <div className={styles.quizActions}>
        {questions.length === 1 ? undefined : (
          <>
            <Button
              disabled={index === 0}
              icon={ArrowLeft}
              onClick={() => setIndex(index - 1)}
              text={tUi(`previousQuestion`)}
              type="ghost"
            />
            <Button
              disabled={answer === undefined || index + 1 === questions.length}
              icon={ArrowRight}
              onClick={() => setIndex(index + 1)}
              text={tUi(`nextQuestion`)}
            />
          </>
        )}
        {score === undefined ? undefined : (
          <div className={styles.score}>
            <output>{score}</output>
            <Button
              icon={RotateCcw}
              onClick={() => {
                setIndex(0);
                setAnswers({});
              }}
              text={tUi(`restartQuiz`)}
              type="ghost"
            />
          </div>
        )}
      </div>
    </section>
  );
};

export const StudyView = ({
  nested,
  points,
  questions,
  summary,
  title,
}: z.infer<typeof lesson> & { nested?: boolean }) => (
  <section className={styles.result} data-result="study">
    <ResultHeader
      icon={BookOpen}
      meta={tUi(`questions`, { count: questions.length })}
      nested={nested}
      summary={summary}
      title={title}
    />
    <div className={styles.study}>
      <section className={styles.ideas}>
        <div className={styles.sectionTitle}>
          <BookOpen aria-hidden size={19} />
          <h3>{tUi(`keyIdeas`)}</h3>
        </div>
        <ol className={styles.points}>
          {points.map(point => (
            <li key={point}>{point}</li>
          ))}
        </ol>
      </section>
      <Quiz questions={questions} />
    </div>
  </section>
);
