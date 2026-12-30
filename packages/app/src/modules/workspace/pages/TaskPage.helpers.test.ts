/* @vitest-environment node */
/* eslint-disable unicorn/no-null */
import type { TaskHumanRequest, TaskMessage, TaskNode } from "@snappy/tasks";

import { $locale } from "@snappy/ui";
import { describe, expect, it } from "vitest";

const withRussianLocale =
  <Result>(test: () => Result) =>
  async () => {
    const previousLocale = $locale();
    $locale.set(`ru`);
    try {
      await test();
    } finally {
      $locale.set(previousLocale);
    }
  };

import { CurrentTaskStep } from "../core/CurrentTaskStep";
import { TaskPageDetails } from "./TaskPage.helpers";

const {
  answeredHumans,
  answersLocked,
  answerText,
  autonomyHint,
  canClarifyStatus,
  canPauseStatus,
  canResumeStatus,
  canStopStatus,
  childAsks,
  composerHintText,
  composerPlaceholder,
  happeningText,
  isAccessRequest,
  isExpiredAccessError,
  isLongRunning,
  needText,
  pageHumans,
  pendingHumans,
  questionConsequence,
  questionSource,
  questionTree,
  resultText,
  stageHalted,
  taskBackTarget,
  unreadAssistantCount,
} = TaskPageDetails;

const human = (input: Partial<TaskHumanRequest> & Pick<TaskHumanRequest, `id` | `question`>): TaskHumanRequest => ({
  answer: null,
  answeredAt: null,
  createdAt: `2026-01-01T00:00:00.000Z`,
  kind: `question`,
  options: [],
  sourceRunId: null,
  sourceTaskId: null,
  status: `pending`,
  taskId: `task-1`,
  ...input,
});

const message = (input: Partial<TaskMessage> & Pick<TaskMessage, `id` | `role`>): TaskMessage => ({
  attachments: [],
  content: `текст`,
  createdAt: `2026-01-01T00:00:00.000Z`,
  taskId: `task-1`,
  ...input,
});

const node = (input: Partial<TaskNode> = {}): TaskNode => ({
  artifacts: [],
  autonomy: `collaborative`,
  budgetRub: null,
  children: [],
  createdAt: `2026-01-01T00:00:00.000Z`,
  currentStepId: `write`,
  finishedAt: null,
  goal: `Сделать страницу`,
  humans: [],
  id: `task-1`,
  messages: [],
  model: null,
  models: {},
  parentRunId: null,
  parentTaskId: null,
  pluginId: `coding`,
  projectId: null,
  rootTaskId: `task-1`,
  spentRub: 0,
  status: `running`,
  steps: [
    { id: `plan`, status: `done`, title: `План` },
    { detail: `Собираю каркас`, id: `write`, status: `running`, title: `Код` },
  ],
  title: `Лендинг`,
  updatedAt: `2026-01-01T00:00:00.000Z`,
  userId: `user-1`,
  view: { kind: `progress`, title: `Пишу код` },
  ...input,
});

describe(`pendingHumans`, () => {
  it(
    `collects pending questions from the task and nested children`,
    withRussianLocale(() => {
      const child = node({
        humans: [human({ id: `h-2`, question: `Цвет?`, taskId: `child-1` })],
        id: `child-1`,
        title: `Макет`,
      });

      const task = node({
        children: [child],
        humans: [human({ id: `h-1`, question: `Стек?` }), human({ id: `h-3`, question: `Старый`, status: `answered` })],
      });

      expect(pendingHumans(task).map(item => item.id)).toStrictEqual([`h-1`, `h-2`]);
    }),
  );

  it(
    `finds a root question and a hosted child question on the parent tree`,
    withRussianLocale(() => {
      const child = node({ id: `child-1`, parentTaskId: `task-1`, status: `waiting_human`, title: `Макет` });

      const parent = node({
        children: [child],
        humans: [
          human({ id: `h-root`, question: `Стек?`, sourceTaskId: `task-1` }),
          human({ id: `h-child`, question: `Цвет?`, sourceTaskId: `child-1` }),
        ],
        status: `waiting_human`,
      });

      expect(pendingHumans(parent).map(item => item.id)).toStrictEqual([`h-root`, `h-child`]);
      expect(pendingHumans(child)).toStrictEqual([]);
    }),
  );
});

describe(`answeredHumans`, () => {
  it(
    `collects answered questions and reads the stored answer text`,
    withRussianLocale(() => {
      const child = node({
        humans: [
          human({ answer: { answer: `Синий` }, id: `h-2`, question: `Цвет?`, status: `answered`, taskId: `child-1` }),
        ],
        id: `child-1`,
      });

      const task = node({
        children: [child],
        humans: [
          human({ answer: { answer: `React` }, id: `h-1`, question: `Стек?`, status: `answered` }),
          human({ id: `h-3`, question: `Ещё нет` }),
        ],
      });

      expect(answeredHumans(task).map(item => item.id)).toStrictEqual([`h-1`, `h-2`]);
      expect(answerText({ answer: `React` })).toBe(`React`);
      expect(answerText(null)).toBe(``);
    }),
  );
});

describe(`questionSource`, () => {
  it(
    `names the executor when the source is the current task`,
    withRussianLocale(() => {
      expect(questionSource(node(), null)).toBe(`Вопрос Snappy`);
      expect(questionSource(node(), `task-1`)).toBe(`Вопрос Snappy`);
    }),
  );

  it(
    `names the child task when the source is a subtask`,
    withRussianLocale(() => {
      const task = node({ children: [node({ id: `child-1`, title: `Макет` })] });

      expect(questionSource(task, `child-1`)).toBe(`Вопрос от подзадачи «Макет»`);
    }),
  );
});

describe(`unreadAssistantCount`, () => {
  it(
    `counts only unseen assistant messages`,
    withRussianLocale(() => {
      const messages = [
        message({ id: `m-1`, role: `user` }),
        message({ id: `m-2`, role: `assistant` }),
        message({ id: `m-3`, role: `assistant` }),
      ];

      expect(unreadAssistantCount(messages, new Set([`m-2`]))).toBe(1);
      expect(unreadAssistantCount(messages, new Set([`m-2`, `m-3`]))).toBe(0);
    }),
  );
});

describe(`CurrentTaskStep`, () => {
  it(
    `prefers currentStepId and falls back to the running step`,
    withRussianLocale(() => {
      expect(CurrentTaskStep(node())?.id).toBe(`write`);
      expect(CurrentTaskStep(node({ currentStepId: null }))?.title).toBe(`Код`);
    }),
  );
});

describe(`questionConsequence`, () => {
  it(
    `explains waiting and access separately`,
    withRussianLocale(() => {
      expect(questionConsequence(`question`)).toContain(`задача ждёт`);
      expect(questionConsequence(`access`)).toContain(`не продолжит`);
      expect(isAccessRequest(`permission`)).toBe(true);
    }),
  );
});

describe(`isLongRunning`, () => {
  it(
    `flags a running task whose snapshot is stale`,
    withRussianLocale(() => {
      const task = node({ updatedAt: `2026-01-01T00:00:00.000Z` });

      expect(isLongRunning(task, Date.parse(`2026-01-01T00:00:50.000Z`))).toBe(true);
      expect(isLongRunning(task, Date.parse(`2026-01-01T00:00:10.000Z`))).toBe(false);
      expect(isLongRunning(node({ status: `paused` }), Date.parse(`2026-01-01T00:01:00.000Z`))).toBe(false);
    }),
  );
});

describe(`needText`, () => {
  it(
    `returns the question or a count`,
    withRussianLocale(() => {
      expect(needText([])).toBeUndefined();
      expect(needText([human({ id: `h-1`, question: `Какой стек?` })])).toBe(`Какой стек?`);
      expect(needText([human({ id: `h-1`, question: `A` }), human({ id: `h-2`, question: `B` })])).toBe(
        `Нужно ответить на 2 вопроса`,
      );
    }),
  );
});

describe(`happeningText`, () => {
  it(
    `puts the user need and a long step ahead of the view title`,
    withRussianLocale(() => {
      expect(happeningText(node(), [human({ id: `h-1`, question: `Стек?` })], false)).toBe(`Нужен ваш ответ`);
      expect(happeningText(node({ status: `running` }), [human({ id: `h-2`, question: `Цвет?` })], false)).toBe(
        `Нужен ваш ответ`,
      );
      expect(happeningText(node(), [], true)).toBe(`Шаг занимает дольше обычного`);
      expect(happeningText(node(), [], false)).toBe(`Пишу код`);
    }),
  );
});

describe(`resultText`, () => {
  it(
    `describes artifacts and unfinished work`,
    withRussianLocale(() => {
      expect(resultText(node())).toBe(`Результат появится здесь`);
      expect(
        resultText(
          node({
            artifacts: [
              {
                createdAt: `2026-01-01T00:00:00.000Z`,
                id: `a-1`,
                kind: `file`,
                metadata: {},
                mime: `text/plain`,
                taskId: `task-1`,
                text: ``,
                title: `Отчёт`,
                url: ``,
              },
            ],
          }),
        ),
      ).toBe(`1 артефакт`);
    }),
  );
});

describe(`canStopStatus`, () => {
  it(
    `allows stop on live work and resume only after pause or failure`,
    withRussianLocale(() => {
      expect(canStopStatus(`running`)).toBe(true);
      expect(canPauseStatus(`waiting_human`)).toBe(false);
      expect(canPauseStatus(`running`)).toBe(true);
      expect(canResumeStatus(`paused`)).toBe(true);
      expect(canResumeStatus(`failed`)).toBe(true);
      expect(canResumeStatus(`cancelled`)).toBe(false);
      expect(canStopStatus(`waiting_human`)).toBe(true);
      expect(canClarifyStatus(`done`)).toBe(true);
      expect(canClarifyStatus(`paused`)).toBe(false);
      expect(canClarifyStatus(`failed`)).toBe(false);
    }),
  );
});

describe(`childAsks`, () => {
  it(
    `marks a child that is waiting for an answer`,
    withRussianLocale(() => {
      expect(childAsks(node({ status: `waiting_human` }))).toBe(true);
      expect(childAsks(node({ humans: [human({ id: `h-1`, question: `Цвет?` })] }))).toBe(true);
      expect(childAsks(node())).toBe(false);
    }),
  );
});

describe(`taskBackTarget`, () => {
  it(
    `returns home for a root task and the parent path for a child`,
    withRussianLocale(() => {
      expect(taskBackTarget(null)).toStrictEqual({ label: `Назад к работам`, path: `/` });
      expect(taskBackTarget(`parent-1`)).toStrictEqual({
        label: `Назад к родительской задаче`,
        path: `/tasks/parent-1`,
      });
    }),
  );
});

describe(`isExpiredAccessError`, () => {
  it(
    `recognizes access failures`,
    withRussianLocale(() => {
      expect(isExpiredAccessError(`Unauthorized`)).toBe(true);
      expect(isExpiredAccessError(`task not found`)).toBe(false);
    }),
  );
});

describe(`questionTree`, () => {
  it(
    `reads hosted questions from the root while a child page is open`,
    withRussianLocale(() => {
      const child = node({ id: `child-1`, parentTaskId: `task-1`, rootTaskId: `task-1`, status: `waiting_human` });

      const root = node({
        children: [child],
        humans: [human({ id: `h-child`, question: `Цвет?`, sourceTaskId: `child-1` })],
        status: `waiting_human`,
      });

      expect(pendingHumans(questionTree(child, root)).map(item => item.id)).toStrictEqual([`h-child`]);
      expect(pendingHumans(questionTree(child, undefined))).toStrictEqual([]);
      expect(answersLocked(pageHumans(child, questionTree(child, root), `pending`).length)).toBe(true);
    }),
  );
});

describe(`pageHumans`, () => {
  it(
    `keeps only the child questions when the root hosts several requests`,
    withRussianLocale(() => {
      const grandchild = node({
        id: `grand-1`,
        parentTaskId: `child-1`,
        rootTaskId: `task-1`,
        status: `waiting_human`,
        title: `Кнопка`,
      });

      const child = node({
        children: [grandchild],
        id: `child-1`,
        parentTaskId: `task-1`,
        rootTaskId: `task-1`,
        status: `waiting_human`,
        title: `Макет`,
      });

      const sibling = node({ id: `child-2`, parentTaskId: `task-1`, rootTaskId: `task-1`, title: `Текст` });

      const root = node({
        children: [child, sibling],
        humans: [
          human({ id: `h-root`, question: `Стек?`, sourceTaskId: `task-1` }),
          human({ id: `h-child`, question: `Цвет?`, sourceTaskId: `child-1` }),
          human({ id: `h-grand`, question: `Размер?`, sourceTaskId: `grand-1` }),
          human({ id: `h-legacy`, question: `Форма?`, taskId: `child-1` }),
          human({ id: `h-sib`, question: `Шрифт?`, sourceTaskId: `child-2` }),
          human({
            answer: { answer: `Синий` },
            id: `h-old`,
            question: `Старый`,
            sourceTaskId: `child-1`,
            status: `answered`,
          }),
        ],
        status: `waiting_human`,
      });

      expect(pageHumans(child, root, `pending`).map(item => item.id)).toStrictEqual([`h-child`, `h-grand`, `h-legacy`]);
      expect(pageHumans(root, root, `pending`).map(item => item.id)).toStrictEqual([
        `h-root`,
        `h-child`,
        `h-grand`,
        `h-legacy`,
        `h-sib`,
      ]);
      expect(pageHumans(child, root, `answered`).map(item => item.id)).toStrictEqual([`h-old`]);
    }),
  );
});

describe(`answersLocked`, () => {
  it(
    `locks the composer only while a question card is available`,
    withRussianLocale(() => {
      expect(answersLocked(1)).toBe(true);
      expect(answersLocked(0)).toBe(false);
    }),
  );

  it(
    `keeps the child composer open when the hosted question is missing`,
    withRussianLocale(() => {
      const child = node({ id: `child-1`, parentTaskId: `task-1`, rootTaskId: `task-1`, status: `waiting_human` });

      expect(answersLocked(pendingHumans(questionTree(child, undefined)).length)).toBe(false);
      expect(answersLocked(pendingHumans(child).length)).toBe(false);
    }),
  );
});

describe(`composerPlaceholder`, () => {
  it(
    `separates an answer from a clarification and a restart`,
    withRussianLocale(() => {
      expect(composerPlaceholder(`waiting_human`, 1)).toBe(`Сначала ответьте на вопрос`);
      expect(composerPlaceholder(`running`, 0)).toBe(`Уточнение к текущей работе…`);
      expect(composerPlaceholder(`running`, 1)).toBe(`Сначала ответьте на вопрос`);
      expect(composerPlaceholder(`done`, 0)).toBe(`Что изменить в результате…`);
      expect(composerPlaceholder(`paused`, 0)).toBe(`Новая формулировка задачи…`);
      expect(composerPlaceholder(`failed`, 0)).toBe(`Новая формулировка задачи…`);
      expect(composerPlaceholder(`cancelled`, 0)).toBe(`Новая формулировка задачи…`);
    }),
  );
});

describe(`composerHintText`, () => {
  it(
    `points to the question card and keeps send errors visible`,
    withRussianLocale(() => {
      expect(composerHintText(false, 0, undefined)).toBe(`Нет сети. Сообщение можно отправить после восстановления.`);
      expect(composerHintText(true, 1, undefined)).toBe(`Ответ пишите в карточке выше`);
      expect(composerHintText(true, 0, `Не удалось отправить сообщение`)).toBe(`Не удалось отправить сообщение`);
      expect(composerHintText(true, 0, `Не удалось отправить ответ`)).toBe(`Не удалось отправить ответ`);
      expect(composerHintText(true, 0, undefined)).toBeUndefined();
    }),
  );
});

describe(`autonomyHint`, () => {
  it(
    `explains the three real autonomy modes`,
    withRussianLocale(() => {
      expect(autonomyHint(`auto`)).toBe(`Решает сам`);
      expect(autonomyHint(`collaborative`)).toBe(`Спросит, если важно`);
      expect(autonomyHint(`manual`)).toBe(`Согласует решения`);
    }),
  );
});

describe(`stageHalted`, () => {
  it(
    `treats paused and finished work as halted`,
    withRussianLocale(() => {
      expect(stageHalted(`cancelled`)).toBe(true);
      expect(stageHalted(`paused`)).toBe(true);
      expect(stageHalted(`failed`)).toBe(true);
      expect(stageHalted(`running`)).toBe(false);
      expect(stageHalted(`waiting_human`)).toBe(false);
    }),
  );
});
