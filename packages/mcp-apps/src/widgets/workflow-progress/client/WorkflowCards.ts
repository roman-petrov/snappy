/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
import type { WorkflowStep } from "@snappy/do/workflow";

import { _ } from "@snappy/core";

import type { WorkflowCard, WorkflowCardTone } from "./WorkflowCard";

type MutableCard = {
  children: MutableCard[];
  done: number;
  id: string;
  kind: WorkflowStep[`kind`];
  label: string;
  mark: string;
  percent: number;
  spinning: boolean;
  tail: string;
  tone: WorkflowCardTone;
  total: number;
};

const toneOf = (step: WorkflowStep): WorkflowCardTone => {
  if (step.status === `ok`) {
    return `ok`;
  }
  if (step.status === `fail`) {
    return `fail`;
  }
  if (step.status === `running`) {
    return `run`;
  }
  if (step.status === `blocked` || step.status === `slot`) {
    return `wait`;
  }

  return `idle`;
};

const markOf = (step: WorkflowStep) => {
  if (step.kind === `composite`) {
    return `◈`;
  }
  if (step.status === `ok`) {
    return `✓`;
  }
  if (step.status === `fail`) {
    return `✕`;
  }
  if (step.status === `blocked` || step.status === `slot`) {
    return `…`;
  }

  return `○`;
};

const tailOf = (step: WorkflowStep, now: number) => {
  if (step.status === `running` && step.startedAt !== undefined) {
    return `${Math.max(0, Math.round((now - step.startedAt) / _.second))}s`;
  }
  if ((step.status === `ok` || step.status === `fail`) && step.seconds !== undefined) {
    return `${step.seconds}s`;
  }
  if (step.status === `blocked`) {
    return step.lock ?? `locked`;
  }
  if (step.status === `slot`) {
    return `waiting`;
  }

  return ``;
};

const cardOf = (step: WorkflowStep, now: number): MutableCard => ({
  children: [],
  done: step.kind === `leaf` && (step.status === `ok` || step.status === `fail`) ? 1 : 0,
  id: step.id,
  kind: step.kind,
  label: step.label,
  mark: markOf(step),
  percent: 0,
  spinning: step.kind === `leaf` && step.status === `running`,
  tail: step.kind === `leaf` ? tailOf(step, now) : ``,
  tone: step.kind === `leaf` ? toneOf(step) : `idle`,
  total: step.kind === `leaf` ? 1 : 0,
});

const finalize = (card: MutableCard): WorkflowCard => {
  if (card.kind === `leaf`) {
    return { ...card };
  }

  const children = card.children.map(finalize);
  const total = children.reduce((sum, child) => sum + child.total, 0);
  const done = children.reduce((sum, child) => sum + child.done, 0);

  const tone: WorkflowCardTone = children.some(child => child.tone === `fail`)
    ? `fail`
    : children.some(child => child.tone === `run`)
      ? `run`
      : children.some(child => child.tone === `wait`)
        ? `wait`
        : children.length > 0 && children.every(child => child.tone === `ok`)
          ? `ok`
          : `idle`;

  return {
    ...card,
    children,
    done,
    mark: `◈`,
    percent: Math.round(_.percent(done, total)),
    tail: total === 0 ? `` : `${done}/${total}`,
    tone,
    total,
  };
};

const build = (steps: readonly WorkflowStep[], now: number): readonly WorkflowCard[] => {
  const cards = new Map<string, MutableCard>();
  const roots: MutableCard[] = [];

  for (const step of steps) {
    const card = cardOf(step, now);
    cards.set(step.id, card);
    const parent = step.parentId === undefined ? undefined : cards.get(step.parentId);
    if (parent === undefined) {
      roots.push(card);
    } else {
      parent.children.push(card);
    }
  }

  return roots.map(finalize);
};

export const WorkflowCards = { build };
