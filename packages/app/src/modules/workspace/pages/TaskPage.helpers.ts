/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { TaskAutonomy, TaskHumanRequest, TaskMessage, TaskNode, TaskStatus, TaskStepStatus } from "@snappy/tasks";

import { tUi, type WorkspaceMessage } from "../../../locales/WorkspaceLocale";

const statusLabel = (status: TaskStatus) =>
  ({
    cancelled: tUi(`stopped`),
    done: tUi(`done`),
    failed: tUi(`error`),
    paused: tUi(`paused`),
    queued: tUi(`queued`),
    running: tUi(`running`),
    waiting_human: tUi(`answerNeeded`),
  })[status];

const stepStatusLabel = (status: TaskStepStatus) =>
  ({ done: tUi(`done`), failed: tUi(`error`), pending: tUi(`waiting`), running: tUi(`now`), skipped: tUi(`skipped`) })[
    status
  ];

const pendingHumans = (task: TaskNode): TaskHumanRequest[] => [
  ...task.humans.filter(human => human.status === `pending`),
  ...task.children.flatMap(pendingHumans),
];

const answeredHumans = (task: TaskNode): TaskHumanRequest[] => [
  ...task.humans.filter(human => human.status === `answered`),
  ...task.children.flatMap(answeredHumans),
];

const answerText = (answer: TaskHumanRequest[`answer`]) => {
  if (answer === null) {
    return ``;
  }
  const value = answer[`answer`];

  return typeof value === `string` ? value : ``;
};

const findNode = (task: TaskNode, id: string): TaskNode | undefined => {
  if (task.id === id) {
    return task;
  }

  return task.children.map(child => findNode(child, id)).find(found => found !== undefined);
};

const questionSource = (task: TaskNode, sourceTaskId: null | string): string => {
  if (sourceTaskId === null || sourceTaskId === task.id) {
    return tUi(`snappyQuestion`);
  }
  const child = findNode(task, sourceTaskId);

  return child === undefined ? tUi(`subtaskQuestion`) : tUi(`subtaskTitle`, { title: child.title });
};

const unreadAssistantCount = (messages: TaskMessage[], seenIds: ReadonlySet<string>): number =>
  messages.filter(message => message.role === `assistant` && !seenIds.has(message.id)).length;

const isAccessRequest = (kind: string) => kind === `access` || kind === `permission`;
const questionConsequence = (kind: string) => (isAccessRequest(kind) ? tUi(`permissionRequired`) : tUi(`answerOrStop`));

const isLongRunning = (task: TaskNode, now: number, thresholdMs = 45_000) => {
  if (task.status !== `running` && task.status !== `queued`) {
    return false;
  }
  const updated = Date.parse(task.updatedAt);

  return Number.isFinite(updated) && now - updated > thresholdMs;
};

const isActiveStatus = (status: TaskStatus) => [`queued`, `running`].includes(status);
const canStopStatus = (status: TaskStatus) => [`paused`, `queued`, `running`, `waiting_human`].includes(status);
const canPauseStatus = (status: TaskStatus) => [`queued`, `running`].includes(status);
const canResumeStatus = (status: TaskStatus) => status === `paused` || status === `failed`;
const canClarifyStatus = (status: TaskStatus) => status === `done`;

const taskBackTarget = (parentTaskId: null | string | undefined) =>
  parentTaskId === undefined || parentTaskId === null
    ? { label: tUi(`backToWorks`), path: `/` }
    : { label: tUi(`backToParent`), path: `/tasks/${parentTaskId}` };

const childAsks = (child: TaskNode) => child.status === `waiting_human` || pendingHumans(child).length > 0;

const needText = (pending: TaskHumanRequest[]) => {
  if (pending.length === 0) {
    return undefined;
  }
  if (pending.length === 1) {
    return pending[0]?.question ?? tUi(`yourAnswerNeeded`);
  }

  return tUi(`pendingCount`, { count: pending.length });
};

const happeningText = (task: TaskNode, pending: TaskHumanRequest[], longRunning: boolean) => {
  if (pending.length > 0) {
    return tUi(`yourAnswerNeeded`);
  }
  if (longRunning) {
    return tUi(`stepSlow`);
  }

  return task.view.title ?? statusLabel(task.status);
};

const resultText = (task: TaskNode) => {
  if (task.artifacts.length > 0) {
    return task.artifacts.length === 1 ? tUi(`oneArtifact`) : tUi(`artifactCount`, { count: task.artifacts.length });
  }
  if ([`image`, `report`, `text`, `video`].includes(task.view.kind)) {
    return task.view.title ?? tUi(`hasResult`);
  }
  if (task.status === `done`) {
    return tUi(`workDone`);
  }
  if (task.status === `cancelled`) {
    return tUi(`workStopped`);
  }
  if (task.status === `failed`) {
    return tUi(`noResult`);
  }

  return tUi(`resultPlaceholder`);
};

const nodeIds = (task: TaskNode): string[] => [task.id, ...task.children.flatMap(nodeIds)];
const questionTree = (task: TaskNode, host: TaskNode | undefined) => host ?? task;

const pageHumans = (page: TaskNode, tree: TaskNode, status: `answered` | `pending`) => {
  const collected = status === `pending` ? pendingHumans(tree) : answeredHumans(tree);
  if (page.id === tree.id) {
    return collected;
  }
  const ids = new Set(nodeIds(page));

  return collected.filter(human => ids.has(human.sourceTaskId ?? human.taskId));
};

const answersLocked = (pendingCount: number) => pendingCount > 0;

const composerPlaceholder = (status: TaskStatus, pendingCount: number) => {
  if (answersLocked(pendingCount)) {
    return tUi(`answerFirst`);
  }
  if (status === `queued` || status === `running`) {
    return tUi(`clarificationPlaceholder`);
  }
  if (status === `done`) {
    return tUi(`editResultPlaceholder`);
  }

  return tUi(`rephrasePlaceholder`);
};

const composerHintText = (online: boolean, pendingCount: number, actionError: undefined | WorkspaceMessage) => {
  if (!online) {
    return tUi(`offline`);
  }
  if (actionError !== undefined) {
    return actionError;
  }
  if (pendingCount > 0) {
    return tUi(`answerAbove`);
  }

  return undefined;
};

const autonomyHint = (autonomy: TaskAutonomy) =>
  ({ auto: tUi(`autonomousHint`), collaborative: tUi(`collaborativeHint`), manual: tUi(`manualHint`) })[autonomy];

const stageHalted = (status: TaskStatus) => [`cancelled`, `done`, `failed`, `paused`].includes(status);

const isExpiredAccessError = (message: string) =>
  new RegExp(
    `401|403|access denied|forbidden|unauthorized|${`unauthorized`.replace(`z`, `s`)}|истек|истёк|нет доступа`,
    `iu`,
  ).test(message);

export const TaskPageDetails = {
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
  isActiveStatus,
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
  statusLabel,
  stepStatusLabel,
  taskBackTarget,
  unreadAssistantCount,
};
