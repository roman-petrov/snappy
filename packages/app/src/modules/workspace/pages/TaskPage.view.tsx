/* eslint-disable no-void */
/* eslint-disable unicorn/no-null */
import type { ReactNode } from "react";

import { _ } from "@snappy/core";
import { Composer } from "@snappy/sdk/composer";
import { TaskDetailView } from "@snappy/sdk/task-views";
import { Tap } from "@snappy/ui";
import {
  ArrowLeft,
  FileText,
  MessageSquare,
  MessageSquarePlus,
  Pause,
  Play,
  SlidersHorizontal,
  Square,
  Users,
  X,
} from "lucide-react";

import type { useTaskPageState } from "./TaskPage.state";

import { AppShell } from "../../../components";
import { tUi, workspaceCopy } from "../../../locales/WorkspaceLocale";
import { QuestionCard } from "../components/QuestionCard";
import { StageRail } from "../components/StageRail";
import { SubagentList } from "../components/SubagentList";
import { TaskChat } from "../components/TaskChat";
import { TaskSheet } from "../components/TaskSheet";
import { measureComposer } from "./MeasureComposer";
import styles from "./TaskPage.module.scss";

export type TaskPageViewProps = ReturnType<typeof useTaskPageState>;

const missingPage = (text: ReactNode, actions?: ReactNode) => (
  <AppShell active="works" title={<span>{tUi(`task`)}</span>}>
    <div className={styles.missing}>
      <span className={styles.missingText}>{text}</span>
      {actions === undefined ? undefined : <div className={styles.missingActions}>{actions}</div>}
    </div>
  </AppShell>
);

export const TaskPageView = ({
  acting,
  answered,
  autonomyChipRef,
  autonomyLabel,
  autonomyOpen,
  autonomyOptions,
  back,
  backLabel,
  canClarify,
  canPause,
  canResume,
  canStop,
  chatButtonRef,
  chatCloseRef,
  chatOpen,
  childrenAsking,
  childrenButtonRef,
  childrenCloseRef,
  childrenOpen,
  closeChat,
  closeChildren,
  composerBusy,
  composerCanStop,
  composerDisabled,
  composerHint,
  composerPlaceholder,
  composerWrapRef,
  costText,
  dismissReply,
  draft,
  error,
  expired,
  focusComposer,
  hasParent,
  inspecting,
  liveStep,
  loadError,
  loading,
  missing,
  model,
  modelsPanel,
  offline,
  openChat,
  openChild,
  pause,
  pending,
  pluginDetailView: DetailView,
  pluginFlowView: FlowView,
  pluginIcon: PluginIcon,
  pluginTitle,
  questionSource,
  reply,
  resume,
  retry,
  selectedStep,
  selectedStepId,
  selectSource,
  selectStep,
  send,
  setAutonomy,
  setDraft,
  showAnswers,
  source,
  stageHalted,
  stageNow,
  stagesOpen,
  statusText,
  stepDetail,
  stop,
  submitAnswer,
  task,
  toggleAnswers,
  toggleAutonomy,
  toggleChat,
  toggleChildren,
  toggleStages,
  unreadCount,
  update,
}: TaskPageViewProps) => {
  if (loading && task === undefined) {
    return missingPage(tUi(`loadingTask`));
  }
  if (expired) {
    return missingPage(
      tUi(`taskDenied`),
      <Tap cn={styles.retry} onClick={back}>
        {tUi(`toWorks`)}
      </Tap>,
    );
  }
  if (task === undefined) {
    return missingPage(
      missing ? tUi(`taskMissing`) : loadError === undefined ? tUi(`loadTaskFailed`) : workspaceCopy(loadError),
      <>
        {missing ? null : (
          <Tap cn={styles.retry} onClick={retry}>
            {tUi(`retry`)}
          </Tap>
        )}
        <Tap cn={styles.retry} onClick={back}>
          {tUi(`toWorks`)}
        </Tap>
      </>,
    );
  }

  const Icon = PluginIcon ?? FileText;

  const title = (
    <>
      <Tap ariaLabel={backLabel} cn={styles.backButton} onClick={back}>
        <ArrowLeft aria-hidden size={16} />
        {hasParent ? <span className={styles.parentCrumb}>{tUi(`toParent`)}</span> : null}
      </Tap>
      <span className={styles.topIcon}>
        <Icon aria-hidden size={16} />
      </span>
      <span className={styles.topTitle} title={task.title}>
        {workspaceCopy(pluginTitle)}
      </span>
    </>
  );

  const trailing = (
    <div className={styles.trailing}>
      <div className={styles.autonomy}>
        <button
          aria-expanded={autonomyOpen}
          aria-haspopup="true"
          aria-label={tUi(`autonomyLabel`, { mode: workspaceCopy(autonomyLabel) })}
          className={styles.autonomyChip}
          onClick={toggleAutonomy}
          ref={autonomyChipRef}
          type="button"
        >
          <span className={styles.mobileOnly}>
            <SlidersHorizontal aria-hidden size={16} />
          </span>
          <span className={styles.desktopOnly}>{workspaceCopy(autonomyLabel)}</span>
        </button>
        {autonomyOpen ? (
          <div aria-label={tUi(`autonomy`)} className={styles.autonomyMenu}>
            {autonomyOptions.map(option => (
              <Tap
                ariaPressed={option.selected}
                cn={styles.autonomyOption}
                key={option.id}
                onClick={() => void setAutonomy(option.id)}
              >
                <span className={styles.autonomyOptionLabel}>{workspaceCopy(option.label)}</span>
                <span className={styles.autonomyOptionHint}>{option.hint}</span>
              </Tap>
            ))}
          </div>
        ) : null}
      </div>
      {task.children.length > 0 ? (
        <button
          aria-expanded={childrenOpen}
          aria-label={
            childrenAsking.length === 0 ? tUi(`subtasks`) : tUi(`subtasksWaiting`, { count: childrenAsking.length })
          }
          className={styles.action}
          data-asks={childrenAsking.length > 0 ? `true` : undefined}
          onClick={toggleChildren}
          ref={childrenButtonRef}
          type="button"
        >
          <Users aria-hidden size={16} />
          <span className={styles.actionLabel}>{tUi(`subtasks`)}</span>
          <span className={styles.chatBadge}>
            {childrenAsking.length === 0 ? task.children.length : childrenAsking.length}
          </span>
        </button>
      ) : null}
      <Tap
        ariaExpanded={chatOpen}
        ariaLabel={tUi(`taskChat`)}
        buttonRef={chatButtonRef}
        cn={styles.action}
        onClick={toggleChat}
      >
        <MessageSquare aria-hidden size={16} />
        <span className={styles.actionLabel}>{tUi(`chat`)}</span>
        {unreadCount > 0 ? <span className={styles.chatBadge}>{unreadCount}</span> : null}
      </Tap>
      <div className={_.cn(styles.trailing, styles.desktopOnly)}>
        {canPause ? (
          <Tap ariaLabel={tUi(`pause`)} cn={styles.action} disabled={acting} onClick={() => void pause()}>
            <Pause aria-hidden size={16} />
            <span className={styles.actionLabel}>{tUi(`pauseLabel`)}</span>
          </Tap>
        ) : null}
        {canResume ? (
          <button
            aria-label={tUi(`resume`)}
            className={styles.action}
            data-primary="true"
            disabled={acting}
            onClick={() => void resume()}
            type="button"
          >
            <Play aria-hidden size={16} />
            <span className={styles.actionLabel}>{tUi(`resumeLabel`)}</span>
          </button>
        ) : null}
        {canClarify ? (
          <Tap ariaLabel={tUi(`clarifyTask`)} cn={styles.action} onClick={focusComposer}>
            <MessageSquarePlus aria-hidden size={16} />
            <span className={styles.actionLabel}>{tUi(`clarifyLabel`)}</span>
          </Tap>
        ) : null}
        {canStop ? (
          <Tap
            ariaLabel={tUi(`stopTask`)}
            cn={_.cn(styles.action, styles.actionDanger)}
            disabled={acting}
            onClick={() => void stop()}
          >
            <Square aria-hidden size={12} />
            <span className={styles.actionLabel}>{tUi(`stopLabel`)}</span>
          </Tap>
        ) : null}
      </div>
    </div>
  );

  return (
    <AppShell active="works" contentClassName={styles.taskContent} title={title} trailing={trailing}>
      <div className={styles.workspace}>
        <div className={styles.sheetHost}>
          {offline ? <output className={styles.offline}>{tUi(`offline`)}</output> : null}

          {childrenAsking.length > 0 ? (
            <div className={styles.childrenBar}>
              {childrenAsking.map(child => (
                <button
                  aria-label={tUi(`asksTitle`, { title: child.title })}
                  className={styles.childChip}
                  data-asks="true"
                  key={child.id}
                  onClick={() => openChild(child.id)}
                  type="button"
                >
                  <span className={styles.childTitle}>{child.title}</span>
                  <span className={styles.subagentAsk}>{tUi(`asks`)}</span>
                </button>
              ))}
            </div>
          ) : null}

          <div className={styles.workSplit}>
            <div className={styles.body}>
              <div className={styles.mainScroll} data-workspace-scroll="">
                <div className={styles.canvasArea}>
                  <div className={styles.taskHeading}>
                    <h1>{task.title}</h1>
                    <div className={styles.taskMeta}>
                      <output
                        className={styles.statusChip}
                        data-status={pending.length > 0 ? `waiting_human` : task.status}
                      >
                        {workspaceCopy(statusText)}
                      </output>
                      {costText === undefined ? null : (
                        <span className={styles.topCost} title={tUi(`modelCost`)}>
                          {costText}
                        </span>
                      )}
                    </div>
                  </div>
                  {pending.length === 0 ? null : (
                    <section aria-label={tUi(`pendingQuestions`)} className={styles.questionStack}>
                      {pending.map(request => (
                        <QuestionCard
                          key={request.id}
                          onAnswer={submitAnswer}
                          request={request}
                          source={workspaceCopy(questionSource(request.sourceTaskId))}
                        />
                      ))}
                    </section>
                  )}
                  {error === undefined ? null : (
                    <p className={styles.canvasError} role="alert">
                      {workspaceCopy(error)}
                    </p>
                  )}
                  <div
                    className={styles.activity}
                    data-inspecting={inspecting}
                    data-live={task.status === `running` || task.status === `queued`}
                  >
                    {pending.length > 0 && task.view.kind === `progress` ? null : (
                      <div className={styles.canvas} data-view={task.view.kind}>
                        {task.status === `failed` && task.view.kind !== `progress` ? (
                          <p className={styles.canvasError} role="alert">
                            {tUi(`taskFailed`)}
                          </p>
                        ) : null}
                        {DetailView === undefined ? (
                          <TaskDetailView task={task} />
                        ) : (
                          <DetailView
                            key={task.id}
                            onOpenTask={openChild}
                            onUseArtifact={pending.length > 0 || composerBusy ? undefined : selectSource}
                            selectedStepId={selectedStep?.id}
                            task={task}
                          />
                        )}
                      </div>
                    )}
                    {update !== undefined && !chatOpen ? (
                      <Tap cn={styles.agentUpdate} key={update.id} onClick={openChat}>
                        <MessageSquare aria-hidden size={16} />
                        <span>{tUi(`answerSnappy`)}</span>
                        <span>{update.content}</span>
                      </Tap>
                    ) : null}
                    {FlowView === undefined ? (
                      task.steps.length === 0 ? null : (
                        <StageRail
                          currentStepId={liveStep?.id ?? task.currentStepId}
                          detail={stepDetail === undefined ? undefined : workspaceCopy(stepDetail)}
                          expanded={stagesOpen}
                          halted={stageHalted}
                          now={stageNow === undefined ? undefined : workspaceCopy(stageNow)}
                          onSelect={selectStep}
                          onToggle={toggleStages}
                          selectedStepId={selectedStepId}
                          showNow={task.status === `running` && pending.length === 0}
                          steps={task.steps}
                        />
                      )
                    ) : (
                      <FlowView onOpenTask={openChild} task={task} />
                    )}
                  </div>
                  {answered.length > 0 ? (
                    <div className={styles.questionHistory}>
                      <Tap ariaExpanded={showAnswers} cn={styles.questionHistorySummary} onClick={toggleAnswers}>
                        <span>{tUi(`previousAnswers`)}</span>
                        <span className={styles.questionHistoryCount}>{answered.length}</span>
                      </Tap>
                      {showAnswers ? (
                        <div className={styles.questionHistoryList}>
                          {answered.map(item => (
                            <div className={styles.questionHistoryItem} key={item.id}>
                              <span className={styles.questionSource}>{item.question}</span>
                              <span className={styles.questionHistoryAnswer}>{item.answer}</span>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {childrenOpen ? (
              <TaskSheet closeRef={childrenCloseRef} label={tUi(`subtasks`)} onClose={closeChildren}>
                <SubagentList items={task.children} onOpen={openChild} />
              </TaskSheet>
            ) : null}

            {chatOpen ? (
              <TaskSheet closeRef={chatCloseRef} label={tUi(`taskChat`)} onClose={closeChat}>
                <TaskChat task={task} />
              </TaskSheet>
            ) : null}
          </div>

          {reply === undefined ||
          chatOpen ||
          reply.id === update?.id ||
          task.view.text?.trim() === reply.content.trim() ? null : (
            <output className={styles.replyToast}>
              <Tap cn={styles.replyBody} onClick={openChat}>
                <span className={styles.replyLabel}>{tUi(`answerSnappy`)}</span>
                <span className={styles.replyText}>{reply.content}</span>
              </Tap>
              <Tap ariaLabel={tUi(`dismissAnswer`)} cn={styles.replyClose} onClick={dismissReply}>
                <X aria-hidden size={14} />
              </Tap>
            </output>
          )}
        </div>

        <div className={styles.dock} ref={measureComposer}>
          <div className={styles.dockActions}>
            {canPause ? (
              <Tap ariaLabel={tUi(`pause`)} cn={styles.dockButton} disabled={acting} onClick={() => void pause()}>
                <Pause aria-hidden size={16} />
                <span className={styles.dockLabel}>{tUi(`pauseLabel`)}</span>
              </Tap>
            ) : null}
            {canResume ? (
              <button
                aria-label={tUi(`resume`)}
                className={styles.dockButton}
                data-primary="true"
                disabled={acting}
                onClick={() => void resume()}
                type="button"
              >
                <Play aria-hidden size={16} />
                <span className={styles.dockLabel}>{tUi(`resumeLabel`)}</span>
              </button>
            ) : null}
            {canStop ? (
              <Tap
                ariaLabel={tUi(`stopTask`)}
                cn={_.cn(styles.dockButton, styles.actionDanger)}
                disabled={acting}
                onClick={() => void stop()}
              >
                <Square aria-hidden size={12} />
                <span className={styles.dockLabel}>{tUi(`stopLabel`)}</span>
              </Tap>
            ) : null}
          </div>
          <div className={styles.composerWrap} hidden={pending.length > 0} ref={composerWrapRef}>
            <Composer
              busy={composerBusy}
              canStop={composerCanStop}
              disabled={composerDisabled}
              draft={draft}
              extra={
                source === undefined ? undefined : (
                  <div className={styles.source}>
                    <img alt="" height="36" src={source.url} width="36" />
                    <span>{tUi(`sourceLabel`, { title: source.title })}</span>
                    <Tap ariaLabel={tUi(`removeSource`)} onClick={() => selectSource(undefined)}>
                      <X size={17} />
                    </Tap>
                  </div>
                )
              }
              hint={composerHint === undefined ? undefined : workspaceCopy(composerHint)}
              model={model}
              modelsPanel={modelsPanel}
              onDraftChange={setDraft}
              onSend={send}
              onStop={() => void stop()}
              placeholder={workspaceCopy(composerPlaceholder)}
              showStopButton={false}
            />
          </div>
        </div>
      </div>
    </AppShell>
  );
};
