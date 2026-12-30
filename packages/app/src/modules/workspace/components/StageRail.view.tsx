import type { TaskStep } from "@snappy/tasks";

import { Tap } from "@snappy/ui";
import { Check, ChevronDown, Circle, CircleAlert, LoaderCircle, Minus } from "lucide-react";

import type { useStageRailState } from "./StageRail.state";

import { tUi } from "../../../locales/WorkspaceLocale";
import { TaskPageDetails } from "../pages/TaskPage.helpers";
import styles from "../pages/TaskPage.module.scss";

const { stepStatusLabel } = TaskPageDetails;

export type StageRailViewProps = ReturnType<typeof useStageRailState>;

const stepIcon = (status: TaskStep[`status`]) => {
  if (status === `done`) {
    return <Check aria-hidden size={12} />;
  }
  if (status === `failed`) {
    return <CircleAlert aria-hidden size={16} />;
  }
  if (status === `running`) {
    return <LoaderCircle aria-hidden size={16} />;
  }
  if (status === `skipped`) {
    return <Minus aria-hidden size={14} />;
  }

  return <Circle aria-hidden size={9} />;
};

export const StageRailView = ({
  detail,
  doneCount,
  expanded,
  listId,
  now,
  onToggle,
  stages,
  summary,
}: StageRailViewProps) =>
  stages.length === 0 ? undefined : (
    <nav aria-label={tUi(`taskStages`)} className={styles.stageBar}>
      <Tap ariaControls={listId} ariaExpanded={expanded} cn={styles.stageMeta} onClick={onToggle}>
        <ChevronDown aria-hidden size={15} />
        <span>{tUi(`taskStages`)}</span>
        <span className={styles.stageCount}>{tUi(`stageCounter`, { current: doneCount, total: stages.length })}</span>
        {summary === undefined ? undefined : <span className={styles.stageNow}>{summary}</span>}
      </Tap>
      <div className={styles.stageList} hidden={!expanded} id={listId}>
        {stages.map(({ current, interrupted, select, selected, status, step }) => (
          <button
            aria-current={current ? `step` : undefined}
            aria-expanded={selected}
            className={styles.stage}
            data-status={status}
            key={step.id}
            onClick={select}
            type="button"
          >
            <span className={styles.stageIcon} key={status}>
              {stepIcon(status)}
            </span>
            <span>{step.title}</span>
            <span className={styles.stageStatus}>
              {interrupted ? (now ?? tUi(`interrupted`)) : stepStatusLabel(step.status)}
            </span>
            {selected && detail !== undefined ? <span className={styles.inspectorDetail}>{detail}</span> : undefined}
          </button>
        ))}
      </div>
    </nav>
  );
