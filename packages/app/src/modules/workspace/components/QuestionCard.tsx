import { type QuestionCardProps, useQuestionCardState } from "./QuestionCard.state";
import { QuestionCardView } from "./QuestionCard.view";

export type { QuestionCardProps } from "./QuestionCard.state";

export const QuestionCard = (props: QuestionCardProps) => <QuestionCardView {...useQuestionCardState(props)} />;
