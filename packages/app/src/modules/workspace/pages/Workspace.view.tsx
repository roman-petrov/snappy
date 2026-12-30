import { _ } from "@snappy/core";
import { Composer } from "@snappy/sdk/composer";
import { Select } from "@snappy/sdk/select";
import { Tap } from "@snappy/ui";
import { ArrowUpRight, FolderOpen, PenLine } from "lucide-react";
import { Activity } from "react";

import type { useWorkspaceState } from "./Workspace.state";

import { AppShell } from "../../../components";
import { tUi, workspaceCopy } from "../../../locales/WorkspaceLocale";
import { HistoryBoard } from "../components/HistoryBoard";
import { TaskCard } from "../components/TaskCard";
import styles from "../Workspace.module.scss";
import { measureComposer } from "./MeasureComposer";

export type WorkspaceViewProps = ReturnType<typeof useWorkspaceState>;

export const WorkspaceView = ({
  active,
  activeMeta,
  autonomy,
  boardError,
  canAdd,
  canSelectProject,
  composerHint,
  createProject,
  draft,
  examples,
  filter,
  filters,
  hasMore,
  history,
  insertExample,
  loading,
  loadingMore,
  loadMore,
  model,
  modelsPanel,
  needs,
  open,
  openDraft,
  openSettings,
  panel,
  pluginComposer: PluginComposer,
  projectId,
  projectNames,
  projects,
  projectsError,
  projectsHint,
  projectsLoading,
  reconnecting,
  retry,
  retryLabel,
  retryProjects,
  selectProject,
  send,
  sending,
  setAutonomy,
  setDraft,
  setFilter,
  setProjectId,
  showExamples,
  showLibrary,
  showSettingsLink,
  stop,
}: WorkspaceViewProps) => {
  const projectPicker =
    canSelectProject && projects.length > 0 ? (
      <Select
        ariaLabel={tUi(`chooseProject`)}
        cn={styles.projectPicker}
        disabled={sending}
        groups={[
          {
            options: projects.map(project => ({ description: project.localPath, id: project.id, label: project.name })),
          },
          ...(projectId === undefined ? [] : [{ options: [{ id: ``, label: tUi(`noProject`) }] }]),
        ]}
        icon={<FolderOpen aria-hidden size={15} />}
        onChange={id => setProjectId(id === `` ? undefined : id)}
        placeholder={tUi(`project`)}
        value={projectId ?? ``}
      />
    ) : canAdd || projects.length > 0 ? (
      <Tap ariaLabel={tUi(`chooseProject`)} cn={styles.projectLink} link="#projects">
        <FolderOpen aria-hidden size={15} />
        <span>{tUi(`project`)}</span>
      </Tap>
    ) : undefined;

  const toolbar = showLibrary ? (
    <Select
      ariaLabel={tUi(`worksFilter`)}
      cn={styles.filters}
      groups={[{ options: filters.map(item => ({ ...item, label: workspaceCopy(item.label) })) }]}
      onChange={id => setFilter(filters.find(item => item.id === id)?.id ?? `all`)}
      value={filter}
    />
  ) : undefined;

  return (
    <AppShell
      active={panel}
      sidebarContent={
        <div className={styles.shortcuts}>
          <Tap ariaControls="composer" ariaKeyShortcuts="/" cn={styles.newDraft} onClick={openDraft}>
            <PenLine size={16} />
            <span>{draft.trim() === `` ? tUi(`newTask`) : tUi(`toDraft`)}</span>
            <kbd>/</kbd>
          </Tap>
          {projects.length > 0 && canAdd ? (
            <>
              <h2>{tUi(`folders`)}</h2>
              {projects.slice(0, 4).map(project => (
                <Tap key={project.id} onClick={() => selectProject(project.id)} tip={project.name}>
                  <FolderOpen size={16} />
                  <span>{project.name}</span>
                </Tap>
              ))}
            </>
          ) : undefined}
        </div>
      }
    >
      <div className={styles.home}>
        {panel === `projects` ? (
          <div className={styles.homeScroll} data-workspace-scroll="">
            <div className={styles.projectPage} id="projects">
              <header className={styles.collection}>
                <div>
                  <h1 id="projects-title">{tUi(`projects`)}</h1>
                  {projectsHint === undefined ? undefined : <p>{workspaceCopy(projectsHint)}</p>}
                </div>
                {canAdd && PluginComposer !== undefined && !projectsLoading ? (
                  <PluginComposer
                    onCreateProject={createProject}
                    onProjectChange={setProjectId}
                    projectId={projectId}
                    projects={projects}
                    standalone
                  />
                ) : undefined}
              </header>
              <section aria-labelledby="folders-title" className={styles.block}>
                <h2 className={styles.foldersTitle} id="folders-title">
                  {tUi(`folders`)}
                  <span>{projects.length}</span>
                </h2>
                {projectsError === undefined ? undefined : (
                  <div className={styles.banner} role="alert">
                    <span>{workspaceCopy(projectsError)}</span>
                    <Tap cn={styles.bannerRetry} onClick={retryProjects}>
                      {tUi(`retry`)}
                    </Tap>
                  </div>
                )}
                {projectsLoading ? (
                  <output aria-label={tUi(`projectsLoading`)} className={styles.projectList}>
                    <span aria-hidden className={styles.projectRow} data-skeleton="" />
                    <span aria-hidden className={styles.projectRow} data-skeleton="" />
                  </output>
                ) : projectsError !== undefined && projects.length === 0 ? undefined : projects.length === 0 ? (
                  canAdd ? undefined : (
                    <p className={styles.quietEmpty}>{tUi(`noProjects`)}</p>
                  )
                ) : (
                  <div className={styles.projectList}>
                    {projects.map(project => (
                      <Tap
                        cn={_.cn(styles.projectRow, project.id === projectId && styles.projectRowSelected)}
                        disabled={!canSelectProject}
                        key={project.id}
                        onClick={() => selectProject(project.id)}
                      >
                        <span className={styles.projectIcon}>
                          <FolderOpen aria-hidden size={26} />
                        </span>
                        <span className={styles.projectBody}>
                          <span className={styles.projectName}>{project.name}</span>
                          <span className={styles.projectPath}>{project.localPath}</span>
                        </span>
                        {canSelectProject ? (
                          <span className={styles.projectState}>
                            {tUi(`newTask`)}
                            <ArrowUpRight aria-hidden size={15} />
                          </span>
                        ) : undefined}
                      </Tap>
                    ))}
                  </div>
                )}

                {showSettingsLink ? (
                  <Tap cn={styles.bannerRetry} onClick={openSettings}>
                    {tUi(`openSettings`)}
                  </Tap>
                ) : undefined}
              </section>
            </div>
          </div>
        ) : undefined}
        <Activity mode={panel === `works` ? `visible` : `hidden`}>
          <div className={styles.homeScroll} data-workspace-scroll="">
            <div className={styles.homeInner}>
              <div className={styles.feed} data-workspace-feed="">
                {showExamples ? (
                  <section aria-labelledby="examples-title" className={styles.block}>
                    <h2 className={styles.blockTitle} id="examples-title">
                      {tUi(`taskExamples`)}
                    </h2>
                    <div className={styles.examples}>
                      {examples.map(example => (
                        <Tap
                          cn={styles.example}
                          key={workspaceCopy(example)}
                          onClick={() => insertExample(workspaceCopy(example))}
                        >
                          {workspaceCopy(example)}
                          <ArrowUpRight aria-hidden size={18} />
                        </Tap>
                      ))}
                    </div>
                  </section>
                ) : undefined}

                {boardError === undefined ? undefined : (
                  <div className={styles.banner} role="alert">
                    <span>{boardError}</span>
                    <Tap cn={styles.bannerRetry} disabled={reconnecting} onClick={retry}>
                      {workspaceCopy(retryLabel)}
                    </Tap>
                  </div>
                )}

                {needs.length > 0 ? (
                  <section aria-labelledby="needs-title" className={styles.needs}>
                    <div className={styles.needsHead}>
                      <h2 className={styles.needsLabel} id="needs-title">
                        {tUi(`inputNeeded`)}
                      </h2>
                      <span className={styles.needsCount}>{needs.length}</span>
                    </div>
                    <p className={styles.needsLead}>{tUi(`answerToContinue`)}</p>
                    <div className={styles.needsList}>
                      {needs.map(({ request, task }) => (
                        <Tap cn={styles.needsItem} key={request.id} onClick={() => open(task)}>
                          <span className={styles.needsCopy}>
                            <span className={styles.needsTask}>{task.title}</span>
                            <span className={styles.needsQuestion}>{request.question}</span>
                          </span>
                          <span className={styles.needsAction}>
                            {tUi(`reply`)}
                            <ArrowUpRight aria-hidden size={14} />
                          </span>
                        </Tap>
                      ))}
                    </div>
                  </section>
                ) : undefined}

                {!loading && active.length === 0 ? undefined : (
                  <section aria-labelledby="active-title" className={styles.block}>
                    <div className={styles.blockHead}>
                      <h2 className={styles.blockTitle} id="active-title">
                        {tUi(`running`)}
                      </h2>
                      <span className={styles.blockMeta}>
                        {loading ? tUi(`loadingLower`) : workspaceCopy(activeMeta)}
                      </span>
                    </div>
                    {loading ? (
                      <output aria-label={tUi(`loadingWorks`)} className={styles.activeList}>
                        <span aria-hidden className={styles.workRow} data-skeleton="" />
                        <span aria-hidden className={styles.workRow} data-skeleton="" />
                      </output>
                    ) : (
                      <div className={styles.activeList}>
                        {active.map(task => (
                          <TaskCard
                            key={task.id}
                            onOpen={open}
                            onStop={stop}
                            projectName={task.projectId === null ? undefined : projectNames[task.projectId]}
                            task={task}
                            variant="active"
                          />
                        ))}
                      </div>
                    )}
                  </section>
                )}

                {showLibrary ? (
                  <HistoryBoard
                    filter={filter}
                    hasMore={hasMore}
                    history={history}
                    loading={loading}
                    loadingMore={loadingMore}
                    loadMore={loadMore}
                    onOpen={open}
                    onResetFilter={() => setFilter(`all`)}
                    projectNames={projectNames}
                    toolbar={toolbar}
                  />
                ) : undefined}
              </div>
            </div>
          </div>
          <section aria-label={tUi(`newTask`)} className={styles.studio} id="composer" ref={measureComposer}>
            <Composer
              busy={sending}
              canStop={false}
              controls={
                <Select
                  ariaLabel={tUi(`newTaskAutonomy`)}
                  cn={styles.autonomy}
                  groups={[
                    {
                      options: [
                        { description: tUi(`autonomousDescription`), id: `auto`, label: tUi(`autonomous`) },
                        { description: tUi(`collaborativeDescription`), id: `collaborative`, label: tUi(`together`) },
                        { description: tUi(`manualDescription`), id: `manual`, label: tUi(`manual`) },
                      ],
                    },
                  ]}
                  onChange={setAutonomy}
                  value={autonomy}
                />
              }
              draft={draft}
              hint={composerHint === undefined ? undefined : workspaceCopy(composerHint)}
              model={model}
              modelsPanel={modelsPanel}
              onDraftChange={setDraft}
              onSend={send}
              placeholder={tUi(`describeTask`)}
              toolbar={projectPicker}
            />
          </section>
        </Activity>
      </div>
    </AppShell>
  );
};
