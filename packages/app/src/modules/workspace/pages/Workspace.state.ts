import type { AiImageQuality, AiReasoningChoice } from "@snappy/ai";
import type { ModelPurpose } from "@snappy/ai/model";
import type { ProjectDto, TaskAttachment, TaskAutonomy, TaskModels, TaskNode, TaskPluginInfo } from "@snappy/tasks";

import { useRouterGo, useRouteStage } from "@snappy/app-router";
import { localizePlugin, useTaskPlugin } from "@snappy/sdk/registry";
import { Language } from "@snappy/ui";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { r } from "../../../data";
import { workspaceCopy, type WorkspaceMessage, workspaceMessage } from "../../../locales/WorkspaceLocale";
import { type BoardFilter, ExampleDraft, SettingsPatch, TaskBoard, useTasks, WorkspaceModel } from "../core";

const {
  canConnectLocalFolder,
  collectExamples,
  composerFocusAllowed,
  partitionBoard,
  showComposerExamples,
  worksCount,
  workspacePanel,
} = TaskBoard;

const { enabledFromSettings, imageQualityOf, modelsFromSettings, preferencePatch, reasoningOf, resolveModel } =
  WorkspaceModel;

const workFilters = (): readonly { id: BoardFilter; label: WorkspaceMessage }[] => [
  { id: `all`, label: workspaceMessage(`all`) },
  { id: `work`, label: workspaceMessage(`work`) },
  { id: `personal`, label: workspaceMessage(`personal`) },
  { id: `projects`, label: workspaceMessage(`projects`) },
];

const focusDraft = () => {
  const field = document.querySelector<HTMLTextAreaElement>(`#composer textarea`);
  field?.focus({ preventScroll: true });
};

const isTypingTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.tagName === `INPUT` ||
    target.tagName === `TEXTAREA` ||
    target.tagName === `SELECT` ||
    target.isContentEditable);

export const useWorkspaceState = () => {
  const go = useRouterGo();
  const { shellPassive } = useRouteStage();
  const { error: listError, hasMore, loading, loadingMore, loadMore, reconnecting, refresh, tasks } = useTasks();
  const [settings, patchSettings] = r.settings();
  const [projects, setProjects] = useState<ProjectDto[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState<undefined | WorkspaceMessage>(undefined);
  const [plugins, setPlugins] = useState<TaskPluginInfo[]>([]);
  const [draft, setDraft] = useState(() => (r.auth() ? (ExampleDraft.read() ?? ``) : ``));
  const [autonomy, setAutonomy] = useState<TaskAutonomy>(`auto`);
  const [projectId, setProjectId] = useState<string | undefined>(undefined);
  const [model, setModel] = useState(``);
  const [models, setModels] = useState<TaskModels>({});
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<undefined | WorkspaceMessage>(undefined);
  const [filter, setFilter] = useState<BoardFilter>(`all`);
  const [hash, setHash] = useState(() => window.location.hash);
  const projectsRevision = useRef(0);
  const focusOnReturn = useRef(false);
  const [pluginsError, setPluginsError] = useState<undefined | WorkspaceMessage>(undefined);
  const [pluginsLoading, setPluginsLoading] = useState(true);
  const [pluginsAttempt, setPluginsAttempt] = useState(0);

  const loadProjects = useCallback(async () => {
    const version = ++projectsRevision.current;
    setProjectsLoading(true);
    setProjectsError(undefined);

    let list: ProjectDto[];
    try {
      list = await r.tasks.projects.list();
    } catch (error: unknown) {
      if (version === projectsRevision.current) {
        setProjectsError(error instanceof Error ? error.message : workspaceMessage(`loadProjectsFailed`));
        setProjectsLoading(false);
      }

      return;
    }
    if (version === projectsRevision.current) {
      setProjects(list);
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    let cancelled = false;
    setPluginsLoading(true);
    setPluginsError(undefined);
    void r.tasks
      .plugins()
      .then(list => {
        if (!cancelled) {
          setPlugins(list);
          setPluginsLoading(false);
          if (!list.some(plugin => plugin.id === `coding` && plugin.enabled)) {
            setProjectId(undefined);
          }
        }

        return undefined;
      })
      .catch(() => {
        if (!cancelled) {
          setPluginsLoading(false);
          setPluginsError(workspaceMessage(`loadPluginsFailed`));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [pluginsAttempt, settings?.enabledPlugins]);

  useEffect(() => {
    if (settings === undefined) {
      return;
    }
    const next = modelsFromSettings(settings);
    setModels(next);
    setModel(next.chat ?? ``);
  }, [settings]);

  useEffect(() => {
    if (r.auth()) {
      ExampleDraft.clear();
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.key !== `/` ||
        event.defaultPrevented ||
        event.isComposing ||
        document.querySelector(`[aria-modal=true]:not([inert]),[role=menu]:not([hidden])`) !== null ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isTypingTarget(event.target) ||
        !composerFocusAllowed(window.location.hash, shellPassive)
      ) {
        return;
      }
      const field = document.querySelector(`#composer textarea`);
      if (field instanceof HTMLTextAreaElement) {
        event.preventDefault();

        focusDraft();
      }
    };
    window.addEventListener(`keydown`, onKeyDown);

    return () => {
      window.removeEventListener(`keydown`, onKeyDown);
    };
  }, [shellPassive]);

  useEffect(() => {
    const sync = () => {
      setHash(window.location.hash);
    };
    window.addEventListener(`hashchange`, sync);

    return () => {
      window.removeEventListener(`hashchange`, sync);
    };
  }, []);

  const panel = workspacePanel(hash);
  const projectPageRevision = useRef(0);

  useLayoutEffect(
    () => () => {
      projectPageRevision.current += 1;
    },
    [panel, shellPassive],
  );
  useEffect(() => {
    if (panel === `works` && (focusOnReturn.current || hash === `#composer`) && !shellPassive) {
      if (hash === `#composer`) {
        window.history.replaceState(window.history.state, ``, window.location.pathname + window.location.search);
        setHash(``);
      }
      focusOnReturn.current = false;
      focusDraft();
    }
  }, [hash, panel, shellPassive]);

  const enabledPlugins = useMemo(() => plugins.filter(plugin => plugin.enabled).map(localizePlugin), [plugins]);
  const clientPlugin = useTaskPlugin(panel === `projects` ? `coding` : ``);

  const examples = useMemo(
    () =>
      enabledPlugins.some(plugin => (plugin.examples?.length ?? 0) > 0)
        ? collectExamples(enabledPlugins, undefined)
        : [
            workspaceMessage(`exampleGreeting`),
            workspaceMessage(`exampleCard`),
            workspaceMessage(`exampleMovies`),
            workspaceMessage(`exampleProject`),
          ],
    [enabledPlugins],
  );

  const board = useMemo(() => partitionBoard(tasks, `all`), [tasks]);

  const projectNames = useMemo(
    () => Object.fromEntries(projects.map(project => [project.id, project.name])),
    [projects],
  );

  const empty = !loading && tasks.length === 0 && listError === undefined;
  const showExamples = showComposerExamples(empty, examples.length, panel);
  const localConnect = canConnectLocalFolder(window.location.hostname);
  const codingPlugin = enabledPlugins.find(plugin => plugin.id === `coding`);

  const projectsHint = localConnect
    ? codingPlugin === undefined
      ? workspaceMessage(`enableCodingToConnect`)
      : workspaceMessage(`chooseProjectLead`)
    : workspaceMessage(`localFoldersOnly`);

  const activeCount = board.active.length;

  const activeMeta =
    activeCount === 0
      ? workspaceMessage(`noActiveWork`)
      : Language.locale() === `ru`
        ? worksCount(activeCount)
        : workspaceMessage(activeCount === 1 ? `worksCountOne` : `worksCountMany`, { count: activeCount });

  const boardError = listError;
  const retryLabel = reconnecting ? workspaceMessage(`reconnecting`) : workspaceMessage(`retryWorks`);

  const send = useCallback(
    async ({ attachments, model: selectedModel }: { attachments: TaskAttachment[]; model?: string }) => {
      const goal = draft.trim() || (attachments.length > 0 ? workspaceCopy(workspaceMessage(`inspectFiles`)) : ``);
      if (goal === `` || sending) {
        return false;
      }
      const input = {
        attachments,
        autonomy,
        goal,
        locale: Language.locale(),
        model: selectedModel ?? models.chat,
        models,
        projectId,
      };
      setSending(true);
      setSubmitError(undefined);
      try {
        const task = await r.tasks.create(input);
        setDraft(current => (current === draft ? `` : current));
        void go(`/tasks/${task.id}`);

        return true;
      } catch (error) {
        setSubmitError(error instanceof Error ? error.message : workspaceMessage(`createTaskFailed`));

        return false;
      } finally {
        setSending(false);
      }
    },
    [autonomy, draft, go, models, projectId, sending],
  );

  const open = useCallback(
    (task: TaskNode) => {
      void go(`/tasks/${task.id}`);
    },
    [go],
  );

  const stop = useCallback((task: TaskNode) => {
    void r.tasks.stop({ id: task.id }).catch((error: unknown) => {
      setSubmitError(error instanceof Error ? error.message : workspaceMessage(`stopFailed`));
    });
  }, []);

  const retry = useCallback(() => {
    void refresh();
  }, [refresh]);

  const retryProjects = useCallback(() => {
    if (projectsError !== undefined) {
      void loadProjects();
    }
    if (pluginsError !== undefined) {
      setPluginsAttempt(value => value + 1);
    }
  }, [loadProjects, pluginsError, projectsError]);

  const selectProject = useCallback(
    (id: string) => {
      if (codingPlugin === undefined) {
        setSubmitError(workspaceMessage(`enableCodingToWork`));

        return;
      }

      setProjectId(id);
      if (panel === `projects`) {
        focusOnReturn.current = true;
        window.location.hash = ``;
      } else {
        focusDraft();
      }
      setSubmitError(undefined);
    },
    [codingPlugin, panel],
  );

  const createProject = useCallback(
    async (input: { localPath: string; name: string }): Promise<ProjectDto> => {
      const name = input.name.trim();
      const localPath = input.localPath.trim();
      if (name === `` || localPath === ``) {
        throw new Error(workspaceCopy(workspaceMessage(`enterProjectNameAndPath`)));
      }
      const revision = projectPageRevision.current;
      const project = await r.tasks.projects.create({ localPath, name });
      setProjects(current => [project, ...current.filter(item => item.id !== project.id)]);

      if (revision === projectPageRevision.current && window.location.hash === `#projects`) {
        selectProject(project.id);
      }

      return project;
    },
    [selectProject],
  );

  const openSettings = useCallback(() => {
    void go(`/settings`);
  }, [go]);

  const changeModel = useCallback(
    async (purpose: ModelPurpose, id: string) => {
      const saveModel = async () => {
        await patchSettings(preferencePatch(purpose, id));
        setModels(current => ({ ...current, [purpose]: id }));
        if (purpose === `chat`) {
          setModel(id);
        }

        return true;
      };

      try {
        return await saveModel();
      } catch (error) {
        setSubmitError(error instanceof Error ? error.message : workspaceMessage(`saveModelFailed`));

        return false;
      }
    },
    [patchSettings],
  );

  const changeQuality = useCallback(
    async (quality: AiImageQuality) =>
      SettingsPatch.save(
        patchSettings,
        { llmImageQuality: quality },
        setSubmitError,
        workspaceMessage(`saveQualityFailed`),
      ),
    [patchSettings],
  );

  const changeReasoning = useCallback(
    async (effort: AiReasoningChoice) =>
      SettingsPatch.save(
        patchSettings,
        { llmReasoningEffort: effort },
        setSubmitError,
        workspaceMessage(`saveReasoningFailed`),
      ),
    [patchSettings],
  );

  return {
    active: board.active,
    activeMeta,
    autonomy,
    boardError,
    canAdd: localConnect && codingPlugin !== undefined,
    canSelectProject: codingPlugin !== undefined,
    composerHint: submitError,
    createProject,
    draft,
    examples,
    filter,
    filters: workFilters(),
    hasMore,
    history: board.history,
    insertExample: (example: string) => {
      setDraft(example);
      focusDraft();
    },
    loading,
    loadingMore,
    loadMore,
    model: resolveModel(model, models.chat, settings?.llmChatModel),
    modelsPanel: {
      enabled: enabledFromSettings(settings),
      imageQuality: imageQualityOf(settings),
      loading: settings === undefined,
      models,
      onImageQualityChange: changeQuality,
      onModelChange: changeModel,
      onOpenSettings: openSettings,
      onReasoningChange: changeReasoning,
      reasoningEffort: reasoningOf(settings),
      scope: `home` as const,
    },
    needs: board.needs,
    open,
    openDraft: () => {
      if (panel === `projects`) {
        focusOnReturn.current = true;
        window.location.hash = ``;

        return;
      }
      window.requestAnimationFrame(focusDraft);
    },
    openSettings,
    panel,
    pluginComposer: clientPlugin?.composer,
    projectId,
    projectNames,
    projects,
    projectsError: projectsError ?? pluginsError,
    projectsHint: pluginsLoading || pluginsError !== undefined ? undefined : projectsHint,
    projectsLoading: projectsLoading || pluginsLoading,
    reconnecting,
    retry,
    retryLabel,
    retryProjects,
    selectProject,
    send,
    sending,
    setAutonomy: (value: string) => {
      const mode = ([`auto`, `manual`, `collaborative`] as const).find(item => item === value);
      if (mode) {
        setAutonomy(mode);
      }
    },
    setDraft,
    setFilter,
    setProjectId,
    showExamples,
    showLibrary: board.history.length > 0 || hasMore,
    showSettingsLink: !pluginsLoading && pluginsError === undefined && codingPlugin === undefined,
    stop,
  };
};
