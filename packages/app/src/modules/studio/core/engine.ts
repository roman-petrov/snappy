/* eslint-disable @typescript-eslint/no-unnecessary-condition, @typescript-eslint/no-unsafe-type-assertion, no-duplicate-imports, unicorn/consistent-destructuring, unicorn/filename-case */
import type { StudioAiRuntime } from "./ai";
import type { AnalyticsData, GreetingData, ScenarioResult, ScenarioRuntime } from "./scenarios";
import type {
  StudioAiContext,
  StudioAttachment,
  StudioBlock,
  StudioMemorySuggestion,
  StudioScenario,
  StudioTurn,
} from "./types";

import { decideIconStyle, detectMemoryCandidate, parseMemoryCommand, scoreImageSuitability } from "./decision";
import {
  analyticsFromText,
  analyticsPromptCanvas,
  analyticsSample,
  generateInteriorVariation,
  greetingCanvas,
  greetingMemories,
  memoryResult,
  runAnalyticsTable,
  runAsk,
  runGreeting,
  runIcon,
  runInterior,
  runLogo,
  uid,
  updateAnalytics,
  updateIcon,
  updateInterior,
  updateLogo,
} from "./scenarios";

export type StudioEngineDeps = {
  ai?: StudioAiRuntime;
  context: StudioAiContext;
  persistImage: (dataUrl: string, prompt: string) => Promise<string>;
};

export const studioRuntime = (deps: StudioEngineDeps): ScenarioRuntime => ({
  ai: deps.ai ?? (undefined as unknown as StudioAiRuntime),
  context: deps.context,
  persistImage: deps.persistImage,
});

const requireAi = (deps: StudioEngineDeps): StudioAiRuntime => {
  if (deps.ai === undefined) {
    throw new Error(`Модель ещё не готова. Подождите секунду и попробуйте снова.`);
  }

  return deps.ai;
};

const memoryBlock = (memories: readonly StudioMemorySuggestion[]): StudioBlock => ({
  id: uid(`memory`),
  items: [...memories],
  title: `Запомнить в профиль?`,
  type: `memory`,
});

export type StudioExecution = {
  blocks: StudioBlock[];
  data: Record<string, unknown>;
  memories?: StudioMemorySuggestion[];
  needsReview?: boolean;
  selected?: Record<string, string>;
  suggestions?: string[];
  title: string;
};

export const finalizeMemories = (result: ScenarioResult, context: StudioAiContext, always = false): StudioExecution => {
  const allowed = always || context.profile.learning;
  const memories = allowed ? result.memories : undefined;

  const blocks =
    memories === undefined || memories.length === 0 ? result.blocks : [...result.blocks, memoryBlock(memories)];

  return {
    blocks,
    data: result.data,
    ...(memories === undefined || memories.length === 0 ? {} : { memories }),
    ...(result.selected === undefined ? {} : { selected: result.selected }),
    ...(result.suggestions === undefined ? {} : { suggestions: result.suggestions }),
    title: result.title,
  };
};

const memoryScenario = async (prompt: string): Promise<StudioExecution> => {
  const suggestion = parseMemoryCommand(prompt) ?? (await detectMemoryCandidate(prompt));
  if (suggestion === undefined) {
    return {
      blocks: [
        {
          id: uid(`heading`),
          subtitle: `Напишите «Запомни: …» или добавьте предпочтение вручную в разделе «Память».`,
          title: `Что запомнить?`,
          type: `heading`,
        },
        {
          id: uid(`status`),
          text: `Не удалось выделить предпочтение из запроса. Например: «Запомни: люблю тёплые оттенки».`,
          tone: `info`,
          type: `status`,
        },
      ],
      data: {},
      suggestions: [`Запомни: люблю тёплые оттенки`, `Открыть память`],
      title: `Память`,
    };
  }
  const result = memoryResult(suggestion, false);

  return {
    blocks: [...result.blocks, memoryBlock([suggestion])],
    data: { ...result.data, ...suggestion },
    memories: [suggestion],
    suggestions: [`Открыть память`],
    title: result.title,
  };
};

export const executeScenario = async (
  deps: StudioEngineDeps,
  input: {
    attachments?: readonly StudioAttachment[];
    needsFreshSearch?: boolean;
    prompt: string;
    scenario: StudioScenario;
  },
): Promise<StudioExecution> => {
  const attachments = [...(input.attachments ?? [])];
  const { prompt, scenario } = input;
  const { context } = deps;

  if (scenario === `memory`) {
    return memoryScenario(prompt);
  }
  if (scenario === `icon`) {
    const styleId = await decideIconStyle(prompt);

    return finalizeMemories(runIcon(prompt, styleId), context);
  }
  if (scenario === `logo`) {
    return finalizeMemories(runLogo(prompt), context);
  }
  if (scenario === `greeting`) {
    const runtime = studioRuntime({ ...deps, ai: requireAi(deps) });

    return finalizeMemories(await runGreeting(runtime, prompt), context);
  }
  if (scenario === `analytics`) {
    const dataAttachment = attachments.find(
      item => item.kind === `data` && item.text !== undefined && item.text.trim() !== ``,
    );
    if (dataAttachment?.text !== undefined) {
      const table = analyticsFromText(dataAttachment.text);
      if (table !== undefined) {
        const runtime = studioRuntime(deps);
        const result = await runAnalyticsTable(runtime, prompt, table, dataAttachment.name, false);

        return finalizeMemories(result, context);
      }
    }

    return finalizeMemories(analyticsPromptCanvas(prompt), context);
  }
  if (scenario === `interior`) {
    const image = attachments.find(item => item.kind === `image` && item.dataUrl !== undefined);
    const result = runInterior(prompt, image?.dataUrl);
    if (image === undefined) {
      return finalizeMemories(result, context);
    }
    const suitability = await scoreImageSuitability({
      height: image.height,
      mime: image.mime,
      name: image.name,
      size: image.size,
      width: image.width,
    });

    const statusBlock: StudioBlock = {
      id: uid(`suitability`),
      text: suitability.note,
      tone: suitability.suitable ? `info` : `warning`,
      type: `status`,
    };

    return finalizeMemories(
      {
        ...result,
        blocks: [...result.blocks, statusBlock],
        data: { ...result.data, suitability: { note: suitability.note, score: suitability.score } },
      },
      context,
    );
  }
  if (scenario === `ask`) {
    const runtime = studioRuntime({ ...deps, ai: requireAi(deps) });

    return finalizeMemories(await runAsk(runtime, prompt, attachments, input.needsFreshSearch === true), context);
  }

  return {
    blocks: [
      {
        id: uid(`status`),
        text: `Не удалось определить сценарий. Опишите задачу подробнее.`,
        tone: `warning`,
        type: `status`,
      },
    ],
    data: {},
    suggestions: [`Сделай иконку для заметок`, `Поздравь маму с днём рождения`],
    title: `Новая задача`,
  };
};

const finalizedUpdate = (result: ScenarioResult, context: StudioAiContext) => {
  const finalized = finalizeMemories(result, context);

  return {
    blocks: finalized.blocks,
    data: finalized.data,
    memories: finalized.memories,
    selected: finalized.selected,
    suggestions: finalized.suggestions,
    title: finalized.title,
  };
};

const iconUpdate = (turn: StudioTurn, action: string, value: string, context: StudioAiContext) => {
  const current = turn.data as unknown as Parameters<typeof updateIcon>[0];
  const previous = turn.selected?.[`concept`];

  const result =
    current === undefined ? undefined : updateIcon(current, action, value, action === `icon:select` ? value : previous);

  return result === undefined ? undefined : finalizedUpdate(result, context);
};

const logoUpdate = (turn: StudioTurn, action: string, value: string, context: StudioAiContext) => {
  const current = turn.data as unknown as Parameters<typeof updateLogo>[0];
  const previous = turn.selected?.[`concept`];

  const result =
    current === undefined ? undefined : updateLogo(current, action, value, action === `logo:select` ? value : previous);

  return result === undefined ? undefined : finalizedUpdate(result, context);
};

const greetingUpdate = (turn: StudioTurn, action: string, value: string, context: StudioAiContext) => {
  const current = turn.data as unknown as GreetingData;
  if (current === undefined || !Array.isArray(current.variants)) {
    return undefined;
  }
  const next: GreetingData =
    action === `greeting:variant`
      ? { ...current, variantId: value }
      : action === `greeting:palette`
        ? { ...current, paletteId: value }
        : action === `greeting:template`
          ? { ...current, templateId: value }
          : current;
  if (next === current) {
    return undefined;
  }
  const blocks = greetingCanvas(next);
  const memories = context.profile.learning ? greetingMemories(next) : undefined;

  return {
    blocks: memories === undefined || memories.length === 0 ? blocks : [...blocks, memoryBlock(memories)],
    data: { ...next },
    ...(memories === undefined || memories.length === 0 ? {} : { memories }),
    selected: { ...turn.selected, palette: next.paletteId, templateId: next.templateId, variant: next.variantId },
    title: next.title,
  };
};

export const applyCanvasUpdate = (
  turn: StudioTurn,
  action: string,
  value: string,
  context: StudioAiContext,
): Partial<StudioTurn> | undefined => {
  if (turn.status !== `ready`) {
    return undefined;
  }
  if (turn.scenario === `icon`) {
    return iconUpdate(turn, action, value, context);
  }
  if (turn.scenario === `logo`) {
    return logoUpdate(turn, action, value, context);
  }
  if (turn.scenario === `greeting`) {
    return greetingUpdate(turn, action, value, context);
  }
  if (turn.scenario === `analytics`) {
    const result = updateAnalytics(turn.data as unknown as AnalyticsData, action, value);
    if (result === undefined) {
      return undefined;
    }

    return { blocks: result.blocks, data: result.data, suggestions: result.suggestions, title: result.title };
  }
  if (turn.scenario === `interior`) {
    const result = updateInterior(turn.data as unknown as Parameters<typeof updateInterior>[0], action, value);
    if (result === undefined) {
      return undefined;
    }

    return {
      blocks: result.blocks,
      data: result.data,
      selected: result.selected,
      suggestions: result.suggestions,
      title: result.title,
    };
  }

  return undefined;
};

export const generateInterior = async (
  deps: StudioEngineDeps,
  current: Parameters<typeof updateInterior>[0],
): Promise<StudioExecution> => {
  const runtime = studioRuntime({ ...deps, ai: requireAi(deps) });
  const result = await generateInteriorVariation(runtime, current);

  return finalizeMemories(result, deps.context);
};

export const applyInteriorImage = (
  current: Parameters<typeof updateInterior>[0] & { paletteId: string; prompt: string; styleId: string },
  imageUrl: string,
  context: StudioAiContext,
): StudioExecution => {
  const base = runInterior(current.prompt, imageUrl);

  const withStyle = updateInterior(
    base.data as unknown as Parameters<typeof updateInterior>[0],
    `interior:style`,
    current.styleId,
  );

  const styledData = (withStyle?.data ?? base.data) as unknown as Parameters<typeof updateInterior>[0];
  const withPalette = updateInterior(styledData, `interior:palette`, current.paletteId);
  const result = withPalette ?? withStyle ?? base;

  return finalizeMemories(result, context);
};

export const runSampleAnalytics = async (
  deps: StudioEngineDeps,
  prompt: string,
  sampleId: string,
): Promise<StudioExecution | undefined> => {
  const sample = analyticsSample(sampleId);
  if (sample === undefined) {
    return undefined;
  }
  const runtime = studioRuntime(deps);
  const result = await runAnalyticsTable(runtime, prompt, sample.table, sample.label, true);

  return finalizeMemories(result, deps.context);
};

export const runUploadedAnalytics = async (
  deps: StudioEngineDeps,
  prompt: string,
  text: string,
  name: string,
): Promise<StudioExecution | undefined> => {
  const table = analyticsFromText(text);
  if (table === undefined) {
    return undefined;
  }
  const runtime = studioRuntime(deps);
  const result = await runAnalyticsTable(runtime, prompt, table, name, false);

  return finalizeMemories(result, deps.context);
};

export const rerunAnalytics = async (
  deps: StudioEngineDeps,
  prompt: string,
  current: AnalyticsData,
): Promise<StudioExecution> => {
  const runtime = studioRuntime(deps);
  const refreshed = await runAnalyticsTable(runtime, prompt, current.table, current.sourceLabel, current.isSample);

  const merged: AnalyticsData = {
    ...(refreshed.data as unknown as AnalyticsData),
    chartKind: current.chartKind,
    dimension: current.dimension,
    metric: current.metric,
  };

  const updated = updateAnalytics(merged, `analytics:chart`, current.chartKind);
  const result = updated ?? refreshed;

  return finalizeMemories(result, deps.context);
};

export const interiorWithSuitability = async (
  execution: StudioExecution,
  attachment: { height?: number; mime: string; name?: string; size?: number; width?: number },
): Promise<StudioExecution> => {
  const suitability = await scoreImageSuitability(attachment);

  const statusBlock: StudioBlock = {
    id: uid(`suitability`),
    text: suitability.note,
    tone: suitability.suitable ? `info` : `warning`,
    type: `status`,
  };

  return {
    ...execution,
    blocks: [...execution.blocks, statusBlock],
    data: { ...execution.data, suitability: { note: suitability.note, score: suitability.score } },
  };
};
