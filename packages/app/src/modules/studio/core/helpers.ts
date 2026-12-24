/* eslint-disable @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unnecessary-condition, @typescript-eslint/prefer-optional-chain, functional/immutable-data, functional/no-expression-statements, functional/no-let, functional/no-loop-statements, no-continue, unicorn/filename-case, unicorn/no-array-reverse, unicorn/prefer-array-last-methods */
import type { StudioAsset, StudioScenario, StudioTurn } from "./types";

export type StudioSeed = { attachments?: StudioAttachmentLike[]; prompt: string };

type StudioAttachmentLike = NonNullable<StudioTurn[`attachments`]>[number];

const seeds = new Map<string, StudioSeed>();

export const newStudioChatId = () => `chat-${crypto.randomUUID()}`;

export const seedStudioChat = (chatId: string, seed: StudioSeed) => {
  seeds.set(chatId, seed);
};

export const takeStudioChatSeed = (chatId: string) => {
  const seed = seeds.get(chatId);
  if (seed !== undefined) {
    seeds.delete(chatId);
  }

  return seed;
};

export const scenarioNeedsAi = (scenario: StudioScenario) => scenario === `ask` || scenario === `greeting`;

export const assetsFromTurn = (turn: StudioTurn): StudioAsset[] => {
  const assets: StudioAsset[] = [];
  for (const block of turn.blocks) {
    if (block.type === `gallery`) {
      assets.push(...block.items);
    } else if (block.type === `compare`) {
      assets.push(block.after);
    }
  }

  return assets;
};

export const selectedAssetFromTurn = (turn: StudioTurn): StudioAsset | undefined => {
  if (turn.scenario === `interior`) {
    const compare = turn.blocks.find(block => block.type === `compare`);
    if (compare !== undefined && compare.type === `compare`) {
      return compare.after;
    }
  }
  const assets = assetsFromTurn(turn);

  return assets.find(asset => asset.selected === true) ?? assets[0];
};

export const latestReadyExportAsset = (turns: readonly StudioTurn[]) => {
  for (let index = turns.length - 1; index >= 0; index -= 1) {
    const turn = turns[index];
    if (turn === undefined || turn.status !== `ready`) {
      continue;
    }
    if (turn.scenario === `interior` && (turn.data as undefined | { resultUrl?: string })?.resultUrl === undefined) {
      continue;
    }
    if (![`greeting`, `icon`, `interior`, `logo`].includes(turn.scenario)) {
      continue;
    }
    const asset = selectedAssetFromTurn(turn);
    if (asset !== undefined && (asset.src !== undefined || asset.svg !== undefined)) {
      return asset;
    }
  }

  return undefined;
};

export const plural = (count: number, one: string, few: string, many: string) => {
  const unitDigit = count % 10;
  const lastTwoDigits = count % 100;
  if (unitDigit === 1 && lastTwoDigits !== 11) {
    return `${count} ${one}`;
  }
  if (unitDigit >= 2 && unitDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return `${count} ${few}`;
  }

  return `${count} ${many}`;
};

export const formatChatTime = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return ``;
  }
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) {
    return `только что`;
  }
  if (minutes < 60) {
    return `${minutes} мин назад`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} ч назад`;
  }
  const days = Math.floor(hours / 24);
  if (days < 7) {
    return `${days} дн назад`;
  }

  return date.toLocaleDateString(`ru-RU`, { day: `numeric`, month: `short` });
};

export const chatTitleFromTurns = (turns: readonly StudioTurn[], fallback = `Новая задача`) => {
  const ready = [...turns].reverse().find(turn => turn.title.trim() !== `` && turn.status !== `working`);

  return (ready?.title ?? turns[0]?.title ?? fallback).slice(0, 120);
};

export const chatPreviewFromTurns = (turns: readonly StudioTurn[]) => {
  const first = turns.find(turn => turn.prompt.trim() !== ``);

  return (first?.prompt ?? `Новая задача`).trim().slice(0, 240);
};

export const chatScenarioFromTurns = (turns: readonly StudioTurn[]) => {
  const last = [...turns].reverse().find(turn => turn.scenario !== `ask` || turn.prompt.trim() !== ``);

  return last?.scenario ?? `ask`;
};
