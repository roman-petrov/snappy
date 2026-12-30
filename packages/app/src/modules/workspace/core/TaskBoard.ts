/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { TaskHumanRequest, TaskNode, TaskPluginInfo, TaskStatus } from "@snappy/tasks";

export type BoardFilter = `all` | `personal` | `projects` | `work`;

type PendingNeed = { request: TaskHumanRequest; task: TaskNode };

type WorkspacePanel = `projects` | `works`;

const fallbackExamples = [
  `Придумай поздравление с днём рождения для коллеги`,
  `Сделай открытку к празднику`,
  `Найди фильмы на вечер`,
  `Помоги разобраться с проектом`,
] as const;

const historyLimit = 6;
const activeStatuses = new Set<TaskStatus>([`paused`, `queued`, `running`, `waiting_human`]);

const activeRank: Record<TaskStatus, number> = {
  cancelled: 9,
  done: 9,
  failed: 9,
  paused: 3,
  queued: 2,
  running: 1,
  waiting_human: 0,
};

const isActiveStatus = (status: TaskStatus) => activeStatuses.has(status);
const workspacePanel = (hash: string): WorkspacePanel => (hash === `#projects` ? `projects` : `works`);

const canConnectLocalFolder = (hostname: string) =>
  [`127.0.0.1`, `::1`, `[::1]`, `home.local`, `localhost`].includes(hostname);

const showComposerExamples = (empty: boolean, exampleCount: number, panel: WorkspacePanel) =>
  empty && exampleCount > 0 && panel === `works`;

const composerFocusAllowed = (hash: string, shellPassive: boolean) => !shellPassive && workspacePanel(hash) === `works`;

const pendingNeeds = (task: TaskNode): PendingNeed[] => [
  ...task.humans.filter(human => human.status === `pending`).map(request => ({ request, task })),
  ...task.children.flatMap(pendingNeeds),
];

const hasProject = (task: TaskNode) => typeof task.projectId === `string` && task.projectId !== ``;

const matchesFilter = (task: TaskNode, filter: BoardFilter) => {
  if (filter === `all`) {
    return true;
  }

  if (filter === `projects`) {
    return hasProject(task);
  }

  if (filter === `work`) {
    return task.pluginId === `coding` || hasProject(task);
  }

  return task.pluginId !== `coding` && !hasProject(task);
};

const collectExamples = (plugins: readonly TaskPluginInfo[], pluginId: string | undefined) => {
  const selected = plugins.find(plugin => plugin.id === pluginId);

  const pooled = plugins
    .flatMap(plugin => plugin.examples ?? [])
    .filter((example, index, list) => list.indexOf(example) === index);

  const selectedExamples = selected?.examples;
  const source = selectedExamples !== undefined && selectedExamples.length > 0 ? selectedExamples : pooled;

  return (source.length > 0 ? source : fallbackExamples).slice(0, 4);
};

const partitionBoard = (tasks: readonly TaskNode[], filter: BoardFilter) => {
  const visible = tasks.filter(task => matchesFilter(task, filter));
  const needs = visible.flatMap(pendingNeeds);

  const active = visible
    .filter(task => isActiveStatus(task.status))
    .toSorted((left, right) => activeRank[left.status] - activeRank[right.status]);

  const history = visible.filter(task => !isActiveStatus(task.status));

  return { active, history, needs, visible };
};

const worksCount = (count: number) => {
  const remainder10 = count % 10;
  const remainder100 = count % 100;

  if (remainder10 === 1 && remainder100 !== 11) {
    return `${count} работа`;
  }

  if (remainder10 >= 2 && remainder10 <= 4 && (remainder100 < 12 || remainder100 > 14)) {
    return `${count} работы`;
  }

  return `${count} работ`;
};

export const TaskBoard = {
  canConnectLocalFolder,
  collectExamples,
  composerFocusAllowed,
  historyLimit,
  partitionBoard,
  showComposerExamples,
  worksCount,
  workspacePanel,
};
