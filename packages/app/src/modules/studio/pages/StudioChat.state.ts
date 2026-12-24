/* eslint-disable @typescript-eslint/naming-convention, @typescript-eslint/no-magic-numbers, @typescript-eslint/no-unsafe-type-assertion, @typescript-eslint/prefer-optional-chain, @typescript-eslint/switch-exhaustiveness-check, no-duplicate-imports, no-unused-vars, prefer-named-capture-group, promise/always-return, react-hooks/exhaustive-deps, react/hook-use-state, regexp/no-unused-capturing-group, regexp/prefer-named-capture-group, require-atomic-updates, unicorn/no-array-reverse, unicorn/prefer-array-last-methods, unicorn/prefer-includes-over-repeated-comparisons, unicorn/try-complexity */
import { useRouterGo } from "@snappy/app-router";
import { useAsyncEffect } from "@snappy/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { AnalyticsData, InteriorData, ScenarioResult } from "../core/scenarios";
import type {
  StudioAttachment,
  StudioBlock,
  StudioChatData,
  StudioMemorySuggestion,
  StudioScenario,
  StudioTurn,
} from "../core/types";

import { r } from "../../../data";
import { Routes } from "../../../Routes";
import {
  decideCanvasFormat,
  decideClarify,
  decideEditAction,
  decideEscalation,
  decideRoute,
  detectMemoryCandidate,
} from "../core/decision";
import {
  applyCanvasUpdate,
  applyInteriorImage,
  executeScenario,
  generateInterior,
  interiorWithSuitability,
  rerunAnalytics,
  runSampleAnalytics,
  runUploadedAnalytics,
} from "../core/engine";
import { csvBlob, downloadBlob, htmlBlob } from "../core/export";
import { fileToAttachment } from "../core/files";
import {
  chatPreviewFromTurns,
  chatScenarioFromTurns,
  chatTitleFromTurns,
  scenarioNeedsAi,
  takeStudioChatSeed,
} from "../core/helpers";
import { analyticsReportHtml } from "../core/report";
import { analyticsCsv, isMemoryOpenPrompt, uid } from "../core/scenarios";
import { useStudioAi } from "../hooks/useStudioAi";
import { useStudioAttachments, useStudioSend } from "../hooks/useStudioAttachments";
import { useStudioData } from "../hooks/useStudioData";

export type StudioChatProps = { chatId: string };

const PALETTES = [`aurora`, `ocean`, `ember`, `forest`, `mono`, `candy`, `sand`, `night`] as const;

const EDIT_HINTS: Record<string, string> = {
  brighter: `светлее`,
  minimal: `минималистичнее`,
  regenerate: `новый вариант`,
  warmer: `теплее`,
};

const isLikelyEditFollowUp = (prompt: string) => {
  const trimmed = prompt.trim();
  const words = trimmed.split(/\s+/u).filter(Boolean).length;

  return (
    trimmed.length <= 72 &&
    words <= 8 &&
    !/(логотип|иконк|поздрав|открытк|интерьер|комнат|отч[ёе]т|таблиц|график|диаграм{2}|вопрос|найди|подбери|посчитай)/iu.test(
      trimmed,
    )
  );
};

const workingTurnBlocks = (title: string, subtitle: string): StudioBlock[] => [
  { id: uid(`working`), subtitle, title, type: `heading` },
];

const clarifyBlock = (): StudioBlock => ({
  action: `clarify:scenario`,
  hint: `Один короткий выбор — дальше соберу канвас сама`,
  id: uid(`clarify`),
  options: [
    { description: `Найти ответ, сравнить или подобрать`, emoji: `💬`, id: `ask`, label: `Вопрос` },
    { description: `Таблица, график и выводы`, emoji: `📊`, id: `analytics`, label: `Отчёт` },
    { description: `Текст и открытка`, emoji: `💌`, id: `greeting`, label: `Поздравление` },
    { description: `Переделка комнаты по фото`, emoji: `🛋️`, id: `interior`, label: `Интерьер` },
    { description: `SVG-концепты`, emoji: `✏️`, id: `icon`, label: `Иконка` },
    { description: `Знак и название бренда`, emoji: `◈`, id: `logo`, label: `Логотип` },
  ],
  prompt: `Что нужно сделать?`,
  type: `choice`,
});

const attachmentSummary = (attachments: readonly StudioAttachment[]) =>
  attachments.map(item => ({
    kind: item.kind,
    mime: item.mime,
    name: item.name,
    ...(item.size === undefined ? {} : { size: item.size }),
  }));

const applyResult = (result: {
  blocks: StudioBlock[];
  data: Record<string, unknown>;
  memories?: StudioMemorySuggestion[];
  selected?: Record<string, string>;
  suggestions?: string[];
  title: string;
}): Partial<StudioTurn> => ({
  blocks: result.blocks,
  data: result.data,
  error: undefined,
  memories: result.memories,
  memoryDecisions: {},
  selected: result.selected,
  stage: undefined,
  status: `ready`,
  suggestions: result.suggestions,
  title: result.title,
});

const failurePatch = (message: string, extraBlocks: StudioBlock[] = []): Partial<StudioTurn> => ({
  blocks: [{ id: uid(`error`), text: message, tone: `warning`, type: `status` }, ...extraBlocks],
  error: message,
  stage: undefined,
  status: `error`,
  title: `Не получилось`,
});

const paletteForEdit = (edit: string) => (edit === `warmer` ? `sand` : edit === `minimal` ? `mono` : `ocean`);

export const useStudioChatState = ({ chatId }: StudioChatProps) => {
  const go = useRouterGo();
  const data = useStudioData();
  const ai = useStudioAi();
  const [turns, setTurnsState] = useState<StudioTurn[]>([]);
  const turnsRef = useRef<StudioTurn[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [chatTitle, setChatTitle] = useState(`Новая задача`);
  const [draft, setDraft] = useState(``);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const seededRef = useRef(false);
  const saveChain = useRef<Promise<void>>(Promise.resolve());
  const [error, setError] = useState<string | undefined>(undefined);

  const { attachments, clearAttachments, handleFilesPicked, picking, removeAttachment } =
    useStudioAttachments(setError);

  useAsyncEffect(async () => {
    setLoaded(false);
    turnsRef.current = [];
    setTurnsState([]);
    seededRef.current = false;
    try {
      const row = await r.studio.chatGet({ id: chatId });
      if (row !== undefined) {
        const stored = row.data as StudioChatData | undefined;
        const saved = Array.isArray(stored?.turns) ? stored.turns : [];

        const normalized = saved.map(turn =>
          turn.status === `working`
            ? {
                ...turn,
                error: `Генерация прервалась при закрытии страницы. Отправьте запрос ещё раз.`,
                stage: undefined,
                status: `error` as const,
              }
            : turn,
        );
        turnsRef.current = normalized;
        setTurnsState(normalized);
        setChatTitle(row.title || chatTitleFromTurns(normalized));
      }
    } catch {
      setError(`Не удалось открыть чат`);
    } finally {
      setLoaded(true);
    }
  }, [chatId]);

  const enqueueSave = useCallback(
    (nextTurns: StudioTurn[], overrideTitle?: string) => {
      if (nextTurns.length === 0) {
        return;
      }
      const title = (overrideTitle ?? chatTitleFromTurns(nextTurns)).slice(0, 120);

      const snapshot = {
        data: { turns: nextTurns, version: 1 } as unknown as Record<string, unknown>,
        id: chatId,
        preview: chatPreviewFromTurns(nextTurns),
        scenario: chatScenarioFromTurns(nextTurns),
        title,
      };
      saveChain.current = saveChain.current
        .then(async () => {
          await r.studio.chatSave(snapshot);
          setChatTitle(title);
        })
        .catch(() => {
          setError(`Не удалось сохранить чат`);
        });
    },
    [chatId],
  );

  const commitTurns = useCallback(
    (nextTurns: StudioTurn[], options?: { save?: boolean; title?: string }) => {
      turnsRef.current = nextTurns;
      setTurnsState(nextTurns);
      if (options?.save !== false) {
        enqueueSave(nextTurns, options?.title);
      }
    },
    [enqueueSave],
  );

  const patchTurn = useCallback(
    (turnId: string, updater: ((turn: StudioTurn) => Partial<StudioTurn>) | Partial<StudioTurn>, save = true) => {
      const now = new Date().toISOString();

      const next = turnsRef.current.map(turn => {
        if (turn.id !== turnId) {
          return turn;
        }
        const patch = typeof updater === `function` ? updater(turn) : updater;

        return { ...turn, ...patch, updatedAt: now };
      });
      commitTurns(next, { save });
    },
    [commitTurns],
  );

  const withBusy = useCallback(async (task: () => Promise<void>) => {
    if (busyRef.current) {
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await task();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const engineDeps = useCallback(
    (atts: readonly StudioAttachment[] = []) => ({
      ai: ai.runtime,
      context: { ...data.context, attachments: [...atts] },
      persistImage: ai.persistImage,
    }),
    [ai.persistImage, ai.runtime, data.context],
  );

  const turnError = useCallback((caught: unknown) => {
    if (caught instanceof Error && caught.message.trim() !== ``) {
      return caught.message;
    }

    return `Не получилось собрать результат. Попробуйте ещё раз.`;
  }, []);

  const executeTurn = useCallback(
    async (
      turnId: string,
      input: {
        attachments?: readonly StudioAttachment[];
        needsFreshSearch?: boolean;
        prompt: string;
        scenario: StudioScenario;
      },
    ) => {
      if (scenarioNeedsAi(input.scenario)) {
        const gate = ai.ensureAi();
        if (gate !== `ready`) {
          patchTurn(turnId, {
            blocks: [
              {
                id: uid(`gate`),
                text:
                  gate === `billing`
                    ? `Для этого сценария нужен активный баланс или свой ключ. Открываю пополнение.`
                    : `Модель ещё загружается. Повторите через секунду.`,
                tone: `warning`,
                type: `status`,
              },
            ],
            scenario: input.scenario,
            stage: undefined,
            status: `ready`,
            title: `Нужна модель`,
          });

          return;
        }
      }
      const atts = [...(input.attachments ?? [])];
      patchTurn(turnId, {
        attachments: atts.length === 0 ? undefined : atts,
        blocks: workingTurnBlocks(
          input.scenario === `analytics`
            ? `Считаю данные и собираю отчёт`
            : input.scenario === `interior`
              ? `Собираю концепт интерьера`
              : input.scenario === `icon` || input.scenario === `logo`
                ? `Рисую векторные концепты`
                : input.scenario === `greeting`
                  ? `Придумываю варианты и открытку`
                  : input.scenario === `memory`
                    ? `Проверяю предпочтение`
                    : `Ищу ответ и собираю канвас`,
          `Обычно это занимает несколько секунд`,
        ),
        error: undefined,
        prompt: input.prompt,
        scenario: input.scenario,
        stage: `working`,
        status: `working`,
        title: `Собираю результат…`,
      });
      try {
        let needsFreshSearch = input.needsFreshSearch === true;
        if (input.scenario === `ask` && !needsFreshSearch) {
          const escalation = await decideEscalation({ promptLength: input.prompt.length });
          needsFreshSearch = escalation.target === `webSearch`;
        }
        const result = await executeScenario(engineDeps(atts), {
          attachments: atts,
          needsFreshSearch,
          prompt: input.prompt,
          scenario: input.scenario,
        });

        const canvasFormat = await decideCanvasFormat({
          hasCompare: result.blocks.some(block => block.type === `compare`),
          hasTable: result.blocks.some(block => block.type === `table`),
          prompt: input.prompt,
          scenario: input.scenario,
        });
        patchTurn(turnId, applyResult({ ...result, data: { ...result.data, canvasFormat } }));
      } catch (error_) {
        patchTurn(turnId, failurePatch(turnError(error_)));
      }
    },
    [ai, engineDeps, patchTurn, turnError],
  );

  const applyTurnResult = useCallback(
    (turnId: string, result: Parameters<typeof applyResult>[0] | ScenarioResult) => {
      patchTurn(turnId, applyResult(result));
    },
    [patchTurn],
  );

  const regenerateInteriorTurn = useCallback(
    async (turnId: string, current: InteriorData) => {
      const gate = ai.ensureAi();
      if (gate !== `ready`) {
        return;
      }
      patchTurn(turnId, {
        blocks: workingTurnBlocks(`Переделываю интерьер`, `Сохраняю планировку и меняю мебель, свет и материалы`),
        error: undefined,
        stage: `generating-image`,
        status: `working`,
      });
      try {
        const execution = await generateInterior(engineDeps(), current);
        patchTurn(turnId, applyResult(execution));
      } catch (error_) {
        patchTurn(turnId, {
          blocks: [
            { id: uid(`error`), text: turnError(error_), tone: `warning`, type: `status` },
            ...(turnsRef.current.find(turn => turn.id === turnId)?.blocks.filter(block => block.type !== `heading`) ??
              []),
          ],
          error: turnError(error_),
          stage: undefined,
          status: `error`,
        });
      }
    },
    [ai, engineDeps, patchTurn, turnError],
  );

  const applyEditToActive = useCallback(
    async (active: StudioTurn, edit: string, _prompt: string) => {
      const hint = EDIT_HINTS[edit] ?? edit;
      if (edit === `regenerate`) {
        if (active.scenario === `greeting`) {
          await executeTurn(active.id, {
            attachments: active.attachments,
            prompt: active.prompt,
            scenario: `greeting`,
          });

          return;
        }
        if (active.scenario === `interior`) {
          await regenerateInteriorTurn(active.id, active.data as unknown as InteriorData);

          return;
        }
        if (active.scenario === `logo`) {
          const current = active.data as unknown as { paletteId: string };
          const index = PALETTES.indexOf(current.paletteId as (typeof PALETTES)[number]);
          const nextPalette = PALETTES[(index + 1) % PALETTES.length] ?? `aurora`;
          const result = applyCanvasUpdate(active, `logo:palette`, nextPalette, data.context);
          if (result !== undefined) {
            patchTurn(active.id, {
              ...result,
              blocks: [
                ...(result.blocks ?? active.blocks),
                { id: uid(`edit-note`), text: `Применила: ${hint} — новая палитра.`, tone: `success`, type: `status` },
              ],
            });
          }

          return;
        }
        if (active.scenario === `icon`) {
          const result = applyCanvasUpdate(active, `new-concepts`, ``, data.context);
          if (result !== undefined) {
            patchTurn(active.id, {
              ...result,
              blocks: [
                ...(result.blocks ?? active.blocks),
                { id: uid(`edit-note`), text: `Применила: ${hint} — новые концепты.`, tone: `success`, type: `status` },
              ],
            });
          }

          return;
        }
      }

      const isVisual =
        active.scenario === `greeting` ||
        active.scenario === `icon` ||
        active.scenario === `logo` ||
        active.scenario === `interior`;
      if (!isVisual) {
        return;
      }
      const palette = paletteForEdit(edit);

      const paletteAction =
        active.scenario === `greeting`
          ? `greeting:palette`
          : active.scenario === `icon`
            ? `icon:palette`
            : active.scenario === `logo`
              ? `logo:palette`
              : `interior:palette`;

      const applyPalette = active.scenario === `greeting` && edit === `minimal` ? `elegant` : palette;
      const first = applyCanvasUpdate(active, paletteAction, applyPalette, data.context);
      if (first === undefined) {
        return;
      }
      let merged: StudioTurn = { ...active, ...first };
      if (edit === `minimal`) {
        switch (active.scenario) {
          case `greeting`: {
            const withTemplate = applyCanvasUpdate(merged, `greeting:template`, `minimal`, data.context);
            if (withTemplate !== undefined) {
              merged = { ...merged, ...withTemplate };
            }

            break;
          }
          case `icon`: {
            const withStyle = applyCanvasUpdate(merged, `icon:style`, `line`, data.context);
            if (withStyle !== undefined) {
              merged = { ...merged, ...withStyle };
            }

            break;
          }
          case `interior`: {
            const withStyle = applyCanvasUpdate(merged, `interior:style`, `minimal`, data.context);
            if (withStyle !== undefined) {
              merged = { ...merged, ...withStyle };
            }

            break;
          }
          // No default
        }
      }
      const nextBlocks: StudioBlock[] = [
        ...merged.blocks,
        { id: uid(`edit-note`), text: `Применила к канвасу: ${hint}.`, tone: `success`, type: `status` },
      ];

      const shouldRegenerate =
        active.scenario === `interior` &&
        (active.data as unknown as InteriorData | undefined)?.resultUrl !== undefined &&
        ai.canUseAi;
      patchTurn(active.id, { ...merged, blocks: nextBlocks }, !shouldRegenerate);
      if (shouldRegenerate) {
        await regenerateInteriorTurn(active.id, merged.data as unknown as InteriorData);
      }
    },
    [ai.canUseAi, data.context, executeTurn, patchTurn, regenerateInteriorTurn],
  );

  const submit = useCallback(
    async (rawPrompt: string, rawAttachments: readonly StudioAttachment[] = []) => {
      const prompt = rawPrompt.trim();
      if (prompt === `` && rawAttachments.length === 0) {
        return;
      }
      if (busyRef.current) {
        return;
      }
      if (isMemoryOpenPrompt(prompt)) {
        await go(Routes.studio.memory);

        return;
      }
      await withBusy(async () => {
        const active = [...turnsRef.current]
          .reverse()
          .find(turn => turn.status === `ready` && [`greeting`, `icon`, `interior`, `logo`].includes(turn.scenario));
        if (active !== undefined && rawAttachments.length === 0 && isLikelyEditFollowUp(prompt)) {
          const edit = await decideEditAction(prompt);
          if (edit !== `none`) {
            await applyEditToActive(active, edit, prompt);

            return;
          }
        }

        const now = new Date().toISOString();
        const turnId = `turn-${crypto.randomUUID()}`;

        const working: StudioTurn = {
          ...(rawAttachments.length === 0 ? {} : { attachments: [...rawAttachments] }),
          blocks: workingTurnBlocks(`Собираю результат…`, `Определяю сценарий и формат канваса`),
          createdAt: now,
          id: turnId,
          prompt,
          scenario: `ask`,
          stage: `routing`,
          status: `working`,
          title: `Собираю результат…`,
          updatedAt: now,
        };
        commitTurns([...turnsRef.current, working]);

        try {
          const preferenceCandidate =
            rawAttachments.length === 0 && prompt.length <= 120 && !/[?？]/u.test(prompt)
              ? await detectMemoryCandidate(prompt)
              : undefined;

          const route =
            preferenceCandidate === undefined
              ? await decideRoute(prompt, attachmentSummary(rawAttachments))
              : { needsFreshSearch: false, scenario: `memory` as const };

          const clarify = await decideClarify(prompt, route);
          if (clarify) {
            patchTurn(turnId, {
              blocks: [clarifyBlock()],
              data: { clarifyAttachments: rawAttachments, clarifyPrompt: prompt },
              error: undefined,
              scenario: `ask`,
              stage: undefined,
              status: `ready`,
              suggestions: undefined,
              title: `Уточним задачу`,
            });

            return;
          }
          await executeTurn(turnId, {
            attachments: rawAttachments,
            needsFreshSearch: route.needsFreshSearch,
            prompt,
            scenario: route.scenario,
          });
        } catch (error_) {
          patchTurn(turnId, failurePatch(turnError(error_)));
        }
      });
    },
    [applyEditToActive, commitTurns, executeTurn, go, patchTurn, turnError, withBusy],
  );

  useEffect(() => {
    if (!loaded || !data.loaded || seededRef.current) {
      return;
    }
    seededRef.current = true;
    const seed = takeStudioChatSeed(chatId);
    if (seed !== undefined) {
      void submit(seed.prompt, seed.attachments ?? []);
    }
  }, [chatId, data.loaded, loaded, submit]);

  const send = useStudioSend({ attachments, clearAttachments, draft, onSubmit: submit, setDraft });

  const handleMemory = useCallback(
    async (turnId: string, suggestion: StudioMemorySuggestion, save: boolean) => {
      if (!save) {
        patchTurn(turnId, turn => ({ memoryDecisions: { ...turn.memoryDecisions, [suggestion.key]: `dismissed` } }));

        return;
      }
      try {
        await r.studio.preferenceSave({
          category: suggestion.category,
          id: `pref-${suggestion.category}-${suggestion.key}`.slice(0, 120),
          key: suggestion.key,
          label: suggestion.label.slice(0, 140),
          value: suggestion.value.slice(0, 240),
        });
        patchTurn(turnId, turn => ({ memoryDecisions: { ...turn.memoryDecisions, [suggestion.key]: `saved` } }));
        await data.refresh();
      } catch {
        setError(`Не удалось сохранить предпочтение`);
      }
    },
    [data, patchTurn],
  );

  const handleUpload = useCallback(
    (turnId: string, action: string, file: File) => {
      const turn = turnsRef.current.find(item => item.id === turnId);
      if (turn === undefined) {
        return;
      }
      if (action === `analytics:upload`) {
        void withBusy(async () => {
          try {
            const attachment = await fileToAttachment(file);
            if (attachment.kind !== `data` || attachment.text === undefined || attachment.text.trim() === ``) {
              setError(`Нужен CSV, TSV или текстовый файл с таблицей`);

              return;
            }
            const execution = await runUploadedAnalytics(engineDeps(), turn.prompt, attachment.text, attachment.name);
            if (execution === undefined) {
              patchTurn(turnId, {
                blocks: [
                  {
                    id: uid(`upload-error`),
                    text: `В файле не нашлось колонок и строк. Проверьте, что первая строка — названия колонок.`,
                    tone: `warning`,
                    type: `status`,
                  },
                ],
                error: `Не удалось разобрать таблицу`,
                status: `error`,
              });

              return;
            }
            patchTurn(turnId, { ...applyResult(execution), attachments: [...(turn.attachments ?? []), attachment] });
          } catch (error_) {
            setError(turnError(error_));
          }
        });

        return;
      }
      if (action === `interior:upload`) {
        void withBusy(async () => {
          try {
            const attachment = await fileToAttachment(file);
            if (attachment.kind !== `image` || attachment.dataUrl === ``) {
              setError(`Нужно изображение комнаты`);

              return;
            }
            const current = turn.data as unknown as InteriorData;
            const url = await ai.persistImage(attachment.dataUrl, current.prompt);

            const base = {
              ...current,
              paletteId: current.paletteId || `aurora`,
              prompt: current.prompt,
              styleId: current.styleId || `scandi`,
            };

            const execution = applyInteriorImage(base, url, data.context);

            const withSuitability = await interiorWithSuitability(execution, {
              height: attachment.height,
              mime: attachment.mime,
              name: attachment.name,
              size: attachment.size,
              width: attachment.width,
            });
            patchTurn(turnId, {
              ...applyResult(withSuitability),
              attachments: [...(turn.attachments ?? []), attachment],
            });
          } catch (error_) {
            setError(turnError(error_));
          }
        });
      }
    },
    [ai.persistImage, data.context, engineDeps, patchTurn, setError, turnError, withBusy],
  );

  const handleAction = useCallback(
    (turnId: string, action: string, value: string) => {
      const turn = turnsRef.current.find(item => item.id === turnId);
      if (turn === undefined) {
        return;
      }
      if (action === `export`) {
        document.querySelector(`#studio-result-export`)?.scrollIntoView({ behavior: `smooth`, block: `start` });

        return;
      }

      if (action === `clarify:scenario`) {
        const scenario = value as StudioScenario;
        const stored = turn.data as undefined | { clarifyAttachments?: StudioAttachment[]; clarifyPrompt?: string };
        void withBusy(async () => {
          await executeTurn(turnId, {
            attachments: stored?.clarifyAttachments ?? turn.attachments ?? [],
            prompt: stored?.clarifyPrompt ?? turn.prompt,
            scenario,
          });
        });

        return;
      }

      if (action === `analytics:sample`) {
        void withBusy(async () => {
          const execution = await runSampleAnalytics(engineDeps(), turn.prompt, value);
          if (execution !== undefined) {
            applyTurnResult(turnId, execution);
          }
        });

        return;
      }

      if (action === `analytics:actions`) {
        const current = turn.data as unknown as AnalyticsData;
        if (value === `download-csv`) {
          downloadBlob(`snappy-report-${Date.now()}.csv`, csvBlob(analyticsCsv(current)));

          return;
        }
        if (value === `more`) {
          void withBusy(async () => {
            try {
              const execution = await rerunAnalytics(engineDeps(), turn.prompt, current);
              applyTurnResult(turnId, execution);
            } catch (error_) {
              setError(turnError(error_));
            }
          });
        }

        return;
      }

      if (action === `generate` || action === `regenerate`) {
        const current = turn.data as unknown as InteriorData;
        void withBusy(async () => {
          await regenerateInteriorTurn(turnId, current);
        });

        return;
      }

      const updated = applyCanvasUpdate(turn, action, value, data.context);
      if (updated !== undefined) {
        patchTurn(turnId, updated);
      }
    },
    [applyTurnResult, data.context, engineDeps, executeTurn, patchTurn, regenerateInteriorTurn, turnError, withBusy],
  );

  const handleSuggestion = useCallback(
    (prompt: string) => {
      const normalized = prompt.trim().toLocaleLowerCase(`ru-RU`);
      if (normalized === `открыть память`) {
        void go(Routes.studio.memory);

        return;
      }
      if (normalized === `начать новую задачу`) {
        void go(Routes.$.home);

        return;
      }
      if (busyRef.current) {
        return;
      }
      setDraft(``);
      clearAttachments();
      void submit(prompt);
    },
    [clearAttachments, go, submit],
  );

  const exportReport = useCallback((turnId: string, format: `csv` | `html`) => {
    const turn = turnsRef.current.find(item => item.id === turnId);
    if (turn === undefined || turn.scenario !== `analytics`) {
      return;
    }
    const current = turn.data as unknown as AnalyticsData;
    const base = `snappy-report-${Date.now()}`;
    if (format === `csv`) {
      downloadBlob(`${base}.csv`, csvBlob(analyticsCsv(current)));
    } else {
      downloadBlob(`${base}.html`, htmlBlob(analyticsReportHtml(current)));
    }
  }, []);

  const latestTurns = useMemo(() => turns, [turns]);

  return {
    ai,
    attachments,
    busy,
    chatId,
    chatTitle,
    context: data.context,
    contexts: data.contexts,
    data,
    draft,
    error,
    exportReport,
    handleAction,
    handleFilesPicked,
    handleMemory,
    handleSuggestion,
    handleUpload,
    latestTurns,
    loaded,
    picking,
    preferences: data.preferences,
    profile: data.profile,
    removeAttachment,
    send,
    setDraft,
    submit,
  };
};

export type StudioChatState = ReturnType<typeof useStudioChatState>;
