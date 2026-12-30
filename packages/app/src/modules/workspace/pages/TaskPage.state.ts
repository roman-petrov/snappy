/* eslint-disable @typescript-eslint/no-magic-numbers */
import type { AiImageQuality, AiReasoningChoice } from "@snappy/ai";
import type { ModelPurpose } from "@snappy/ai/model";
import type { TaskAttachment, TaskAutonomy, TaskHumanRequest, TaskModels, TaskNode } from "@snappy/tasks";

import { useRouterGo } from "@snappy/app-router";
import { pluginShortName, useTaskPlugin } from "@snappy/sdk/registry";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { r } from "../../../data";
import { workspaceCopy, type WorkspaceMessage, workspaceMessage } from "../../../locales/WorkspaceLocale";
import { SettingsPatch, TaskReload, WorkspaceModel } from "../core";
import { CurrentTaskStep } from "../core/CurrentTaskStep";
import { ShortcutGuard } from "../core/ShortcutGuard";
import { WorkspaceFormat } from "../core/WorkspaceFormat";
import { TaskPageDraft } from "./TaskPage.drafts";
import { TaskPageDetails } from "./TaskPage.helpers";

const {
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
  isActiveStatus,
  isExpiredAccessError,
  isLongRunning,
  needText,
  pageHumans,
  questionSource,
  questionTree,
  resultText,
  stageHalted,
  statusLabel,
  taskBackTarget,
  unreadAssistantCount,
} = TaskPageDetails;

const { clearTaskPageDraft, readTaskPageDraft, writeTaskPageDraft } = TaskPageDraft;
const { enabledFromSettings, imageQualityOf, modelsFromTask, reasoningOf, resolveModel } = WorkspaceModel;
const draftMemory: { current: Record<string, string> } = { current: {} };

const taskPageDraftMemory = {
  clear: (userId: string, taskId: string) => {
    draftMemory.current = clearTaskPageDraft(draftMemory.current, userId, taskId);
  },
  read: (userId: string, taskId: string) => readTaskPageDraft(draftMemory.current, userId, taskId),
  write: (userId: string, taskId: string, draft: string) => {
    draftMemory.current = writeTaskPageDraft(draftMemory.current, userId, taskId, draft);
  },
};

const autonomyLabel = (autonomy: TaskAutonomy) =>
  ({
    auto: workspaceMessage(`auto`),
    collaborative: workspaceMessage(`collaborative`),
    manual: workspaceMessage(`manual`),
  })[autonomy];

const autonomyOptions: TaskAutonomy[] = [`auto`, `collaborative`, `manual`];

const focusIfAvailable = (element: HTMLButtonElement | null) => {
  if (
    element !== null &&
    element.isConnected &&
    element.closest(`[inert]`) === null &&
    element.closest(`[hidden]`) === null
  ) {
    element.focus();
  }
};

export const useTaskPageState = (taskId: string) => {
  const go = useRouterGo();
  const [settings, patchSettings] = r.settings();
  const [task, setTask] = useState<TaskNode | undefined>(undefined);
  const plugin = useTaskPlugin(task?.pluginId ?? ``);
  const [historyId, setHistoryId] = useState<string>();
  const showAnswers = historyId === taskId;
  const [host, setHost] = useState<TaskNode | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<undefined | WorkspaceMessage>(undefined);
  const [sourceId, setSourceId] = useState<string>();
  const [draft, setDraft] = useState(``);
  const [draftReady, setDraftReady] = useState(false);
  const [model, setModel] = useState(``);
  const [models, setModels] = useState<TaskModels>({});
  const [sending, setSending] = useState(false);
  const [acting, setActing] = useState(false);
  const [actionError, setActionError] = useState<undefined | WorkspaceMessage>(undefined);
  const [chatOpen, setChatOpen] = useState(false);
  const [childrenOpen, setChildrenOpen] = useState(false);
  const [autonomyOpen, setAutonomyOpen] = useState(false);
  const [stagesOpen, setStagesOpen] = useState(false);
  const [selectedStepId, setSelectedStepId] = useState<string | undefined>(undefined);
  const [reply, setReply] = useState<undefined | { content: string; id: string }>(undefined);
  const [online, setOnline] = useState(() => (typeof navigator === `undefined` ? true : navigator.onLine));
  const [now, setNow] = useState(() => Date.now());
  const seenAssistant = useRef<undefined | { ids: Set<string>; taskId: string }>(undefined);
  const seenChat = useRef<undefined | { ids: Set<string>; taskId: string }>(undefined);
  const answeringIds = useRef(new Set<string>());
  const restoredDraft = useRef<string | undefined>(undefined);
  const focusChatOnOpen = useRef(false);
  const focusChildrenOnOpen = useRef(false);
  const taskIdRef = useRef(taskId);
  const taskRef = useRef(task);
  const draftRef = useRef(draft);
  const chatButtonRef = useRef<HTMLButtonElement>(null);
  const childrenButtonRef = useRef<HTMLButtonElement>(null);
  const chatCloseRef = useRef<HTMLButtonElement>(null);
  const childrenCloseRef = useRef<HTMLButtonElement>(null);
  const autonomyChipRef = useRef<HTMLButtonElement>(null);
  const composerWrapRef = useRef<HTMLDivElement>(null);

  taskIdRef.current = taskId;
  taskRef.current = task;
  draftRef.current = draft;

  const revision = useRef(0);

  const load = useCallback(async () => {
    const version = ++revision.current;
    const current = () => taskIdRef.current === taskId && revision.current === version;

    const timer = setTimeout(() => {
      if (current()) {
        setLoading(false);
        setLoadError(workspaceMessage(`loadTimeout`));
      }
    }, 15_000);

    const refresh = async () => {
      const next = await r.tasks.get({ id: taskId });
      if (!current()) {
        return;
      }
      clearTimeout(timer);
      setTask(next);
      setHost(previous => (previous?.id === next?.rootTaskId && next?.id !== next?.rootTaskId ? previous : next));
      setLoadError(undefined);
      setLoading(false);
      if (next !== undefined && next.rootTaskId !== next.id) {
        const root = await r.tasks.get({ id: next.rootTaskId });
        if (current() && root !== undefined) {
          setHost(root);
        }
      }
    };
    try {
      await refresh();
    } catch (error) {
      if (current()) {
        setLoadError(error instanceof Error ? error.message : workspaceMessage(`loadTaskFailed`));
      }
    } finally {
      clearTimeout(timer);
      if (current()) {
        setLoading(false);
      }
    }
  }, [taskId]);

  useEffect(() => {
    setTask(undefined);
    setHost(undefined);
    setLoading(true);
    setLoadError(undefined);
    setDraft(``);
    setSourceId(undefined);
    setDraftReady(false);
    restoredDraft.current = undefined;
    setActionError(undefined);
    setActing(false);
    setSending(false);
    answeringIds.current = new Set();
    setChatOpen(window.matchMedia(`(min-width: 1280px)`).matches);
    setChildrenOpen(false);
    setAutonomyOpen(false);
    setStagesOpen(false);
    setSelectedStepId(undefined);
    setReply(undefined);
    seenAssistant.current = undefined;
    seenChat.current = undefined;
    focusChatOnOpen.current = false;
    focusChildrenOnOpen.current = false;

    return () => {
      const { current } = taskRef;
      if (
        current !== undefined &&
        current.userId !== `` &&
        restoredDraft.current === `${current.userId}:${current.id}`
      ) {
        taskPageDraftMemory.write(current.userId, current.id, draftRef.current);
      }
    };
  }, [taskId]);

  useEffect(() => {
    if (task === undefined) {
      return;
    }
    const key = `${task.userId}:${task.id}`;
    if (restoredDraft.current !== key) {
      restoredDraft.current = key;
      setDraft(task.userId === `` ? `` : taskPageDraftMemory.read(task.userId, task.id));
      setDraftReady(true);
    }
  }, [task]);

  useEffect(() => {
    if (
      !draftReady ||
      task === undefined ||
      task.userId === `` ||
      restoredDraft.current !== `${task.userId}:${task.id}`
    ) {
      return;
    }
    taskPageDraftMemory.write(task.userId, task.id, draft);
  }, [draft, draftReady, task]);

  useEffect(() => {
    const reload = TaskReload.debounce(() => {
      void load();
    });

    const off = r.tasks.events.on(reload.schedule);

    const offReconnect = r.onReconnect(() => {
      void load();
    });
    void load();

    return () => {
      off();
      offReconnect();
      revision.current += 1;
      reload.cancel();
    };
  }, [load]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener(`online`, onOnline);
    window.addEventListener(`offline`, onOffline);

    return () => {
      window.removeEventListener(`online`, onOnline);
      window.removeEventListener(`offline`, onOffline);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000);

    return () => {
      window.clearInterval(timer);
    };
  }, []);

  const questions = task === undefined ? undefined : questionTree(task, host);

  const pending = useMemo(
    () => (task === undefined || questions === undefined ? [] : pageHumans(task, questions, `pending`)),
    [questions, task],
  );

  const answered = useMemo(
    () => (task === undefined || questions === undefined ? [] : pageHumans(task, questions, `answered`)),
    [questions, task],
  );

  const active = task !== undefined && isActiveStatus(task.status);
  const longRunning = task?.status === `running` && isLongRunning(task, now);
  const selectedStep = task?.steps.find(step => step.id === selectedStepId);
  const liveStep = task === undefined ? undefined : CurrentTaskStep(task);
  const inspecting = stagesOpen && selectedStepId !== undefined && selectedStepId === liveStep?.id;
  const latest = task?.messages.at(-1);

  const update =
    task?.status === `running` &&
    pending.length === 0 &&
    latest?.role === `assistant` &&
    latest.content.trim() !== `` &&
    latest.content.trim() !== liveStep?.detail?.trim() &&
    (liveStep !== undefined || latest.content.trim() !== task.view.detail?.trim())
      ? latest
      : undefined;

  const childrenAsking = task?.children.filter(childAsks) ?? [];

  const seenChatIds = (() => {
    if (task === undefined) {
      return new Set<string>();
    }
    if (seenChat.current?.taskId !== task.id) {
      seenChat.current = { ids: new Set(task.messages.map(message => message.id)), taskId: task.id };
    }
    if (chatOpen) {
      for (const message of task.messages) {
        seenChat.current.ids.add(message.id);
      }
    }

    return seenChat.current.ids;
  })();

  const unreadCount = task === undefined ? 0 : unreadAssistantCount(task.messages, seenChatIds);

  useEffect(() => {
    if (task === undefined) {
      return;
    }
    const assistants = task.messages.filter(message => message.role === `assistant`);
    const seen = seenAssistant.current;
    if (seen?.taskId !== task.id) {
      seenAssistant.current = { ids: new Set(assistants.map(message => message.id)), taskId: task.id };

      return;
    }

    const fresh = assistants.filter(message => !seen.ids.has(message.id));

    if (fresh.length === 0) {
      return;
    }
    for (const message of fresh) {
      seen.ids.add(message.id);
    }
    const last = fresh.at(-1);
    if (last !== undefined && !chatOpen) {
      setReply({ content: last.content, id: last.id });
    }
  }, [chatOpen, task]);

  useEffect(() => {
    if (reply === undefined) {
      return undefined;
    }
    const timer = window.setTimeout(() => setReply(undefined), 7000);

    return () => {
      window.clearTimeout(timer);
    };
  }, [reply]);

  useEffect(() => {
    const compact = window.matchMedia(`(max-width: 900px)`);

    const collapse = () => {
      if (compact.matches) {
        setChatOpen(false);
        setChildrenOpen(false);
      }
    };
    compact.addEventListener(`change`, collapse);

    return () => compact.removeEventListener(`change`, collapse);
  }, []);
  useEffect(() => {
    if (chatOpen && focusChatOnOpen.current) {
      focusChatOnOpen.current = false;
      chatCloseRef.current?.focus();
    }
  }, [chatOpen]);

  useEffect(() => {
    if (childrenOpen && focusChildrenOnOpen.current) {
      focusChildrenOnOpen.current = false;
      childrenCloseRef.current?.focus();
    }
  }, [childrenOpen]);

  const closeChat = useCallback(() => {
    setChatOpen(false);
    focusIfAvailable(chatButtonRef.current);
  }, []);

  const closeChildren = useCallback(() => {
    setChildrenOpen(false);
    focusIfAvailable(childrenButtonRef.current);
  }, []);

  const closeAutonomy = useCallback(() => {
    setAutonomyOpen(false);
    focusIfAvailable(autonomyChipRef.current);
  }, []);

  const openChat = useCallback(() => {
    focusChatOnOpen.current = true;
    setChatOpen(true);
    setChildrenOpen(false);
    setAutonomyOpen(false);
    setReply(undefined);
  }, []);

  const toggleChat = useCallback(() => {
    const next = !chatOpen;
    focusChatOnOpen.current = next;
    setChatOpen(next);
    if (next) {
      setChildrenOpen(false);
      setAutonomyOpen(false);
      setReply(undefined);
    } else {
      focusIfAvailable(chatButtonRef.current);
    }
  }, [chatOpen]);

  const toggleChildren = useCallback(() => {
    const next = !childrenOpen;
    focusChildrenOnOpen.current = next;
    setChildrenOpen(next);
    if (next) {
      setChatOpen(false);
      setAutonomyOpen(false);
    } else {
      focusIfAvailable(childrenButtonRef.current);
    }
  }, [childrenOpen]);

  const toggleAutonomy = useCallback(() => {
    setAutonomyOpen(current => !current);
  }, []);

  const selectStep = useCallback((id: string) => {
    setSelectedStepId(current => (current === id ? undefined : id));
  }, []);

  const clearStep = useCallback(() => {
    setSelectedStepId(undefined);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== `Escape` || event.defaultPrevented || ShortcutGuard(event.target)) {
        return;
      }
      if (autonomyOpen) {
        event.preventDefault();
        closeAutonomy();

        return;
      }
      if (chatOpen) {
        event.preventDefault();
        closeChat();

        return;
      }
      if (childrenOpen) {
        event.preventDefault();
        closeChildren();

        return;
      }
      if (selectedStepId !== undefined) {
        event.preventDefault();
        clearStep();
      }
    };
    window.addEventListener(`keydown`, onKeyDown);

    return () => {
      window.removeEventListener(`keydown`, onKeyDown);
    };
  }, [autonomyOpen, chatOpen, childrenOpen, clearStep, closeAutonomy, closeChat, closeChildren, selectedStepId]);

  const dismissReply = useCallback(() => {
    setReply(undefined);
  }, []);

  useEffect(() => {
    setModels(modelsFromTask(task?.models, task?.model, settings));
    setModel(resolveModel(task?.models.chat, task?.model, settings?.llmChatModel));
  }, [settings, task?.id, task?.model, task?.models]);

  const source = task?.artifacts.find(item => item.id === sourceId && item.taskId === task.id);

  const send = useCallback(
    async ({ attachments }: { attachments: TaskAttachment[] }) => {
      const content = draft.trim() || (attachments.length > 0 ? workspaceCopy(workspaceMessage(`inspectFiles`)) : ``);
      if (
        content === `` ||
        sending ||
        !online ||
        (task !== undefined && answersLocked(pageHumans(task, questionTree(task, host), `pending`).length))
      ) {
        return false;
      }
      const requestedId = taskId;
      const userId = task?.userId;
      setSending(true);
      setActionError(undefined);
      const persist = async () => {
        if (source !== undefined && attachments.length >= 5) {
          setActionError(workspaceMessage(`tooManyFilesWithSource`));

          return false;
        }
        const files =
          source === undefined
            ? attachments
            : [
                {
                  artifactId: source.id,
                  mime: source.mime || `image/jpeg`,
                  name: source.title || workspaceCopy(workspaceMessage(`sourceVersion`)),
                  size: 0,
                },
                ...attachments,
              ];
        await r.tasks.message({ attachments: files, content, id: requestedId });
        if (userId !== undefined && userId !== ``) {
          taskPageDraftMemory.clear(userId, requestedId);
        }
        if (taskIdRef.current !== requestedId) {
          return false;
        }
        setDraft(``);
        setSourceId(undefined);

        return true;
      };
      try {
        return await persist();
      } catch (error) {
        if (taskIdRef.current === requestedId) {
          setActionError(error instanceof Error ? error.message : workspaceMessage(`sendMessageFailed`));
        }

        return false;
      } finally {
        if (taskIdRef.current === requestedId) {
          setSending(false);
        }
      }
    },
    [draft, host, online, sending, source, task, taskId],
  );

  const runAction = useCallback(
    async (action: () => Promise<unknown>, fail: WorkspaceMessage) => {
      if (acting) {
        return;
      }
      const requestedId = taskId;
      setActing(true);
      setActionError(undefined);
      const perform = async () => {
        await action();
        if (taskIdRef.current === requestedId) {
          await load();
        }
      };
      try {
        await perform();
      } catch (error) {
        if (taskIdRef.current === requestedId) {
          setActionError(error instanceof Error ? error.message : fail);
        }
      } finally {
        if (taskIdRef.current === requestedId) {
          setActing(false);
        }
      }
    },
    [acting, load, taskId],
  );

  const stop = useCallback(async () => {
    await runAction(async () => r.tasks.stop({ id: taskId }), workspaceMessage(`stopFailed`));
  }, [runAction, taskId]);

  const pause = useCallback(async () => {
    await runAction(async () => r.tasks.pause({ id: taskId }), workspaceMessage(`pauseFailed`));
  }, [runAction, taskId]);

  const resume = useCallback(async () => {
    await runAction(async () => r.tasks.resume({ id: taskId }), workspaceMessage(`resumeFailed`));
  }, [runAction, taskId]);

  const focusComposer = useCallback(() => {
    composerWrapRef.current?.querySelector(`textarea`)?.focus();
  }, []);

  const setAutonomy = useCallback(
    async (autonomy: TaskAutonomy) => {
      setAutonomyOpen(false);
      await runAction(async () => r.tasks.setAutonomy({ autonomy, id: taskId }), workspaceMessage(`autonomyFailed`));
    },
    [runAction, taskId],
  );

  const setModelValue = useCallback(
    async (purpose: ModelPurpose, next: string) => {
      const apply = async () => {
        const updated = await r.tasks.setModel({ id: taskId, model: next, purpose });
        setModels(modelsFromTask(updated?.models, updated?.model, settings));
        if (purpose === `chat`) {
          setModel(next);
        }

        return true;
      };
      try {
        return await apply();
      } catch (error) {
        setActionError(error instanceof Error ? error.message : workspaceMessage(`switchModelFailed`));

        return false;
      }
    },
    [settings, taskId],
  );

  const changeQuality = useCallback(
    async (quality: AiImageQuality) =>
      SettingsPatch.save(
        patchSettings,
        { llmImageQuality: quality },
        setActionError,
        workspaceMessage(`saveQualityFailed`),
      ),
    [patchSettings],
  );

  const changeReasoning = useCallback(
    async (effort: AiReasoningChoice) =>
      SettingsPatch.save(
        patchSettings,
        { llmReasoningEffort: effort },
        setActionError,
        workspaceMessage(`saveReasoningFailed`),
      ),
    [patchSettings],
  );

  const openSettings = useCallback(() => {
    void go(`/settings`);
  }, [go]);

  const answerHuman = useCallback(async (request: TaskHumanRequest, value: string) => {
    const trimmed = value.trim();
    if (trimmed === `` || request.status !== `pending` || answeringIds.current.has(request.id)) {
      return;
    }
    answeringIds.current.add(request.id);
    setActionError(undefined);
    try {
      await r.tasks.answer({ answer: { answer: trimmed }, id: request.id });
    } catch (error) {
      answeringIds.current.delete(request.id);
      setActionError(error instanceof Error ? error.message : workspaceMessage(`answerFailed`));
      throw error;
    }
  }, []);

  const backTarget = taskBackTarget(task?.parentTaskId);

  const back = useCallback(() => {
    void go(backTarget.path);
  }, [backTarget.path, go]);

  const openChild = useCallback(
    (id: string) => {
      void go(`/tasks/${id}`);
    },
    [go],
  );

  const retry = useCallback(() => {
    setLoading(true);
    void load();
  }, [load]);

  const expired = typeof loadError === `string` && isExpiredAccessError(loadError);
  const missing = !loading && task === undefined && loadError === undefined;

  const statusText =
    task === undefined
      ? workspaceMessage(`task`)
      : pending.length > 0
        ? workspaceMessage(`answerNeeded`)
        : statusLabel(task.status);

  return {
    acting,
    active,
    answered: answered.map(item => ({ answer: answerText(item.answer), id: item.id, question: item.question })),
    autonomyChipRef,
    autonomyLabel: task === undefined ? `` : autonomyLabel(task.autonomy),
    autonomyOpen,
    autonomyOptions: autonomyOptions.map(id => ({
      hint: autonomyHint(id),
      id,
      label: autonomyLabel(id),
      selected: task?.autonomy === id,
    })),
    back,
    backLabel: backTarget.label,
    canClarify: task !== undefined && canClarifyStatus(task.status),
    canPause: task !== undefined && canPauseStatus(task.status),
    canResume: task !== undefined && canResumeStatus(task.status),
    canStop: task !== undefined && canStopStatus(task.status),
    chatButtonRef,
    chatCloseRef,
    chatOpen,
    childrenAsking,
    childrenButtonRef,
    childrenCloseRef,
    childrenOpen,
    closeChat,
    closeChildren,
    composerBusy: sending,
    composerCanStop: active && pending.length === 0,
    composerDisabled: sending || !online || answersLocked(pending.length),
    composerHint: composerHintText(online, pending.length, actionError),
    composerPlaceholder:
      task === undefined ? workspaceMessage(`addMessage`) : composerPlaceholder(task.status, pending.length),
    composerWrapRef,
    costText: task !== undefined && task.spentRub > 0 ? WorkspaceFormat.price(task.spentRub) : undefined,
    dismissReply,
    draft,
    error: actionError,
    expired,
    focusComposer,
    happening: task === undefined ? `` : happeningText(task, pending, longRunning),
    hasParent: task?.parentTaskId !== undefined && task.parentTaskId !== null,
    inspecting,
    liveStep,
    loadError,
    loading,
    missing,
    model: resolveModel(model, models.chat, task?.model, settings?.llmChatModel),
    modelsPanel: {
      enabled: enabledFromSettings(settings),
      imageQuality: imageQualityOf(settings),
      loading: settings === undefined || task === undefined,
      models,
      onImageQualityChange: changeQuality,
      onModelChange: setModelValue,
      onOpenSettings: openSettings,
      onReasoningChange: changeReasoning,
      reasoningEffort: reasoningOf(settings),
      scope: `task` as const,
    },
    need: needText(pending) ?? workspaceMessage(`nothingRequired`),
    offline: !online,
    openChat,
    openChild,
    pause,
    pending,
    pluginDetailView: plugin?.detailView,
    pluginFlowView: plugin?.flowView,
    pluginIcon: plugin?.icon,
    pluginTitle: pluginShortName(plugin) ?? workspaceMessage(`task`),
    questionSource: (sourceTaskId: null | string) =>
      questions === undefined ? workspaceMessage(`answerQuestion`) : questionSource(questions, sourceTaskId),
    reply,
    result: task === undefined ? `` : resultText(task),
    resume,
    retry,
    selectedStep,
    selectedStepId,
    selectSource: (id: string | undefined) => {
      setSourceId(id);
      focusComposer();
    },
    selectStep,
    send,
    setAutonomy,
    setDraft,
    showAnswers,
    source,
    stageHalted: task?.status !== `running` || pending.length > 0,
    stageNow:
      task === undefined
        ? undefined
        : pending.length > 0
          ? workspaceMessage(`answerNeeded`)
          : longRunning
            ? workspaceMessage(`stepSlow`)
            : task.status === `running`
              ? undefined
              : statusLabel(task.status),
    stagesOpen,
    statusText,
    stepDetail:
      selectedStep === undefined
        ? undefined
        : ((selectedStep.detail?.trim() === `` ? undefined : selectedStep.detail) ??
          (selectedStep.status === `pending`
            ? workspaceMessage(`stepNotStarted`)
            : selectedStep.status === `running`
              ? task !== undefined && stageHalted(task.status)
                ? workspaceMessage(`stepInterrupted`)
                : task !== undefined && task.status !== `running`
                  ? statusLabel(task.status)
                  : (task?.view.detail ?? workspaceMessage(`stepRunning`))
              : selectedStep.status === `done`
                ? workspaceMessage(`stepDone`)
                : selectedStep.status === `failed`
                  ? workspaceMessage(`stepFailed`)
                  : workspaceMessage(`stepSkipped`))),
    stop,
    submitAnswer: answerHuman,
    task,
    toggleAnswers: () => setHistoryId(showAnswers ? undefined : taskId),
    toggleAutonomy,
    toggleChat,
    toggleChildren,
    toggleStages: () => {
      setStagesOpen(value => !value);
      clearStep();
    },
    unreadCount,
    update,
  };
};
