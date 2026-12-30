/* eslint-disable functional/no-expression-statements */
/* eslint-disable unicorn/no-null */
import type { TaskNode } from "@snappy/tasks";

import { pluginShortName, useTaskPlugin } from "@snappy/sdk/registry";
import { heroImageOf, PaperImage, TaskBoardPreview } from "@snappy/sdk/task-views";
import { Tap } from "@snappy/ui";
import { FileText, Square, Star } from "lucide-react";

import { tUi } from "../../../locales/WorkspaceLocale";
import { CurrentTaskStep } from "../core/CurrentTaskStep";
import { WorkspaceFormat } from "../core/WorkspaceFormat";
import { TaskPageDetails } from "../pages/TaskPage.helpers";
import styles from "../Workspace.module.scss";

const { canStopStatus, statusLabel } = TaskPageDetails;
const plain = (value: string) => value.replaceAll(`**`, ``).replaceAll(`__`, ``).trim();

const repeatsTitle = (title: string, value: string) => {
  const stem = title.replace(/…$/u, ``).trim();

  return value === title || (stem !== `` && (value.startsWith(stem) || stem.startsWith(value)));
};

const genericViewTitle = (value: string) =>
  [
    tUi(`changes`),
    tUi(`done`),
    tUi(`files`),
    tUi(`image`),
    tUi(`preview`),
    tUi(`result`),
    tUi(`terminal`),
    tUi(`video`),
  ].includes(value);

const usefulDetail = (task: TaskNode) => {
  const title = plain(task.title);
  const goal = plain(task.goal);
  if (goal !== `` && !repeatsTitle(title, goal) && goal !== `Остановлено пользователем`) {
    return goal;
  }

  const viewTitle = plain(task.view.title ?? ``);
  if (
    viewTitle !== `` &&
    !repeatsTitle(title, viewTitle) &&
    !genericViewTitle(viewTitle) &&
    viewTitle !== `Остановлено пользователем` &&
    viewTitle !== statusLabel(task.status)
  ) {
    return viewTitle;
  }

  return undefined;
};

export type TaskCardProps = {
  gallery?: readonly { id: string; title: string; url: string }[];
  onOpen: (task: TaskNode) => void;
  onSave?: () => void;
  onStop: (task: TaskNode) => void;
  projectName?: string;
  saved?: boolean;
  task: TaskNode;
  variant?: `active` | `history`;
};

export const TaskCard = ({
  gallery,
  onOpen,
  onSave,
  onStop,
  projectName,
  saved,
  task,
  variant = `history`,
}: TaskCardProps) => {
  const plugin = useTaskPlugin(task.pluginId);
  const Icon = plugin?.icon ?? FileText;
  const { kind, title: viewTitle } = task.view;
  const processing = task.status === `running` || task.status === `queued`;
  const Board = variant === `active` && processing ? TaskBoardPreview : (plugin?.boardView ?? TaskBoardPreview);
  const Card = plugin?.cardView;
  if (Card !== undefined) {
    return (
      <Card
        onOpen={() => onOpen(task)}
        onOpenTask={onOpen}
        onStop={() => onStop(task)}
        projectName={projectName}
        task={task}
        variant={variant}
      />
    );
  }
  const active = canStopStatus(task.status);
  const waiting = task.humans.some(human => human.status === `pending`) || task.status === `waiting_human`;
  const detail = usefulDetail(task);
  const price = task.spentRub > 0 ? WorkspaceFormat.price(task.spentRub) : undefined;
  const step = CurrentTaskStep(task);
  const stage = step?.title ?? viewTitle ?? (active ? tUi(`working`) : statusLabel(task.status));
  const preview = plugin?.boardImage?.(task) ?? heroImageOf(task);

  const status = (
    <span className={styles.status} data-status={waiting ? `waiting_human` : task.status}>
      <span className={styles.statusDot} />
      {waiting ? tUi(`answerNeeded`) : statusLabel(task.status)}
    </span>
  );

  if (variant === `active`) {
    return (
      <div className={styles.workRow} data-status={waiting ? `waiting_human` : task.status}>
        <Tap
          ariaLabel={`${task.title}. ${waiting ? tUi(`answerNeeded`) : statusLabel(task.status)}`}
          cn={styles.workRowOpen}
          onClick={() => onOpen(task)}
        >
          {processing && !waiting ? undefined : (
            <div className={styles.workIcon}>
              <Icon size={18} />
            </div>
          )}
          <div className={styles.workMain}>
            <span className={styles.workTitle}>{task.title}</span>
            {detail !== undefined && detail !== `` && detail !== stage ? (
              <span className={styles.workGoal}>{detail}</span>
            ) : null}
            <span className={styles.workMeta}>
              {[projectName, task.children.length > 0 ? tUi(`subtaskCountPrefix`) + task.children.length : undefined]
                .filter(Boolean)
                .join(` · `)}
            </span>
          </div>
          <div className={styles.workSide}>
            {processing ? undefined : status}
            {price === undefined ? null : (
              <span aria-label={`${tUi(`modelCost`)}: ${price}`} className={styles.workPrice} title={tUi(`modelCost`)}>
                {price}
              </span>
            )}
          </div>
          <div className={styles.workBoard}>
            <Board task={task} variant="active" />
          </div>
        </Tap>
        {waiting ? (
          <Tap cn={styles.cardAction} onClick={() => onOpen(task)}>
            {tUi(`reply`)}
          </Tap>
        ) : null}
        {active ? (
          <Tap ariaLabel={tUi(`stopTask`)} cn={styles.stopMini} onClick={() => onStop(task)} tip={tUi(`stopTask`)}>
            <Square aria-hidden fill="currentColor" size={12} />
            <span className={styles.stopMiniLabel}>{tUi(`stopLabel`)}</span>
          </Tap>
        ) : null}
      </div>
    );
  }

  return (
    <article
      className={styles.historyCard}
      data-kind={kind}
      data-photo={preview === undefined ? undefined : true}
      data-status={task.status}
    >
      <div className={styles.openCard}>
        <div className={styles.historyPreviewImg}>
          <span aria-hidden className={styles.listIcon}>
            <Icon size={22} />
          </span>
          {preview === undefined ? (
            <Board task={task} variant="history" />
          ) : (
            <img alt="" loading="lazy" src={preview.url} />
          )}
        </div>
        <Tap
          ariaLabel={`${task.title}. ${waiting ? tUi(`answerNeeded`) : statusLabel(task.status)}`}
          cn={styles.historyBody}
          onClick={() => onOpen(task)}
        >
          <span className={styles.historyTitle}>{task.title}</span>
          {detail === undefined ? undefined : <span className={styles.historyDetail}>{detail}</span>}
          <time dateTime={task.updatedAt}>
            {Number.isNaN(Date.parse(task.updatedAt)) ? undefined : WorkspaceFormat.date(new Date(task.updatedAt))}
          </time>
          <div className={styles.historyFooter}>
            <span className={styles.byline}>
              <Icon size={14} />
              <span>{projectName ?? pluginShortName(plugin) ?? task.pluginId}</span>
            </span>
            {task.status === `done` ? undefined : status}
            {price === undefined ? null : (
              <span
                aria-label={`${tUi(`modelCost`)}: ${price}`}
                className={styles.historyPrice}
                title={tUi(`modelCost`)}
              >
                {price}
              </span>
            )}
          </div>
        </Tap>
      </div>
      {onSave === undefined ? undefined : (
        <Tap
          ariaLabel={(saved === true ? tUi(`removeFavorite`) : tUi(`addFavorite`)) + task.title}
          ariaPressed={saved}
          cn={styles.star}
          onClick={onSave}
        >
          <Star fill={saved === true ? `currentColor` : `none`} size={16} />
        </Tap>
      )}
      {preview === undefined ? undefined : (
        <PaperImage compact gallery={gallery} imageId={task.id} title={task.title} url={preview.url} />
      )}
    </article>
  );
};
