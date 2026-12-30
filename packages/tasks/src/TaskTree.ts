import type { TaskStatus } from "./Types";

import { TaskStatus as Status } from "./TaskStatus";

type TreeNode = { children?: readonly TreeNode[]; status: string };

const knownStatuses = new Set([`cancelled`, `done`, `failed`, `paused`, `queued`, `running`, `waiting_human`]);

const descendantWaiting = (node: TreeNode): boolean =>
  node.status === `waiting_human` || (node.children ?? []).some(descendantWaiting);

const knownStatus = (status: string): status is TaskStatus => knownStatuses.has(status);

const displayStatus = (node: TreeNode): TaskStatus => {
  if (descendantWaiting(node) && !Status.terminal(node.status) && node.status !== `paused`) {
    return `waiting_human`;
  }

  return knownStatus(node.status) ? node.status : `running`;
};

const pendingInTree = <T extends { children?: readonly T[]; humans: readonly { status: string }[] }>(
  node: T,
): T[`humans`][number][] => [
  ...node.humans.filter(human => human.status === `pending`),
  ...(node.children ?? []).flatMap(pendingInTree),
];

export const TaskTree = { displayStatus, pendingInTree };
