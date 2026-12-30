import type { TaskHumanRequest } from "@snappy/tasks";

import { useState } from "react";

import { type WorkspaceMessage, workspaceMessage } from "../../../locales/WorkspaceLocale";
import { TaskPageDetails } from "../pages/TaskPage.helpers";

const { isAccessRequest, questionConsequence } = TaskPageDetails;

export type QuestionCardProps = {
  onAnswer: (request: TaskHumanRequest, value: string) => Promise<void>;
  request: TaskHumanRequest;
  source?: string;
};

export const useQuestionCardState = ({ onAnswer, request, source }: QuestionCardProps) => {
  const [value, setValue] = useState(``);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [fail, setFail] = useState<undefined | WorkspaceMessage>(undefined);
  const options = request.options.filter((option): option is string => typeof option === `string`);
  const access = isAccessRequest(request.kind);
  const locked = busy || done || request.status !== `pending`;

  const answer = async (next: string) => {
    const trimmed = next.trim();
    if (trimmed === `` || locked) {
      return;
    }
    setBusy(true);
    setFail(undefined);
    try {
      await onAnswer(request, trimmed);
      setValue(``);
      setDone(true);
    } catch (error) {
      setFail(error instanceof Error ? error.message : workspaceMessage(`answerFailed`));
    } finally {
      setBusy(false);
    }
  };

  return {
    access,
    answer,
    busy: locked,
    consequence: questionConsequence(request.kind),
    error: fail,
    options,
    question: request.question,
    setValue,
    source: source ?? workspaceMessage(`answerQuestion`),
    value,
  };
};
