/* eslint-disable react/only-export-components */
import {
  defineClientPlugin,
  type PluginBoardProps,
  type PluginComposerProps,
  type PluginDetailProps,
} from "@snappy/sdk/contract";
import { GuidedBrief } from "@snappy/sdk/guided-brief";
import { checklist, lesson, shortlist } from "@snappy/sdk/result-schema";
import {
  ChecklistView,
  RelatedResults,
  resultCopy,
  ResultPreview,
  ShortlistView,
  StudyView,
} from "@snappy/sdk/results";
import { TaskBoardPreview, TaskDetailView } from "@snappy/sdk/task-views";
import { BookOpen, ListChecks, type LucideIcon, Rows3 } from "lucide-react";

import { tUi } from "./Locales";
import { picks, plan, study } from "./Manifests";

const Board = ({
  entries,
  icon,
  label,
  task,
  variant,
}: PluginBoardProps & { entries?: readonly string[]; icon: LucideIcon; label: string }) =>
  entries === undefined ? (
    <TaskBoardPreview task={task} variant={variant} />
  ) : (
    <ResultPreview
      entries={entries}
      icon={icon}
      kind={task.pluginId}
      label={label}
      title={task.view.title ?? task.title}
      variant={variant}
    />
  );

const PicksDetail = ({ task }: PluginDetailProps) => {
  const result = shortlist.safeParse(task.view.data).data;

  return task.view.kind === `cards` && result !== undefined ? (
    <ShortlistView {...result} />
  ) : (
    <TaskDetailView task={task} />
  );
};

const StudyDetail = ({ task }: PluginDetailProps) => {
  const result = lesson.safeParse(task.view.data).data;

  return task.view.kind === `lesson` && result !== undefined ? (
    <StudyView key={JSON.stringify(result.questions)} {...result} />
  ) : (
    <TaskDetailView task={task} />
  );
};

const PlanDetail = ({ onOpenTask, task }: PluginDetailProps) => {
  const result = checklist.safeParse(task.view.data).data;
  if (task.view.kind !== `checklist` || result === undefined) {
    return <TaskDetailView task={task} />;
  }

  const children = task.children.filter(child => child.status === `done`);

  return (
    <>
      <ChecklistView key={task.id} {...result} taskId={task.id} />
      {onOpenTask === undefined || children.length === 0 ? undefined : (
        <RelatedResults items={children} label={tUi(`relatedWork`)} onOpen={onOpenTask} />
      )}
    </>
  );
};

const PicksBrief = ({ onInsertDraft }: PluginComposerProps) => (
  <GuidedBrief
    fields={[tUi(`whatToPick`), tUi(`audience`), tUi(`avoid`)]}
    onInsertDraft={onInsertDraft}
    title={tUi(`createShortlist`)}
  />
);

const StudyBrief = ({ onInsertDraft }: PluginComposerProps) => (
  <GuidedBrief
    fields={[tUi(`topic`), tUi(`level`), tUi(`focus`)]}
    onInsertDraft={onInsertDraft}
    title={tUi(`createStudy`)}
  />
);

const PlanBrief = ({ onInsertDraft }: PluginComposerProps) => (
  <GuidedBrief
    fields={[tUi(`destination`), tUi(`duration`), tUi(`constraints`)]}
    onInsertDraft={onInsertDraft}
    title={tUi(`createPlan`)}
  />
);

export const picksClient = defineClientPlugin({
  boardView: props => {
    const items = shortlist.safeParse(props.task.view.data).data?.items;

    return (
      <Board
        {...props}
        entries={items?.map(item => item.title)}
        icon={Rows3}
        label={resultCopy(`options`, { count: items?.length ?? 0 })}
      />
    );
  },
  composer: PicksBrief,
  detailView: PicksDetail,
  icon: Rows3,
  manifest: picks,
  shortName: { en: `Shortlists`, ru: `Подборки` },
});

export const studyClient = defineClientPlugin({
  boardView: props => {
    const result = lesson.safeParse(props.task.view.data).data;

    return (
      <Board
        {...props}
        entries={result?.points.slice(0, 1)}
        icon={BookOpen}
        label={resultCopy(`questions`, { count: result?.questions.length ?? 0 })}
      />
    );
  },
  composer: StudyBrief,
  detailView: StudyDetail,
  icon: BookOpen,
  manifest: study,
  shortName: { en: `Study`, ru: `Обучение` },
});

export const planClient = defineClientPlugin({
  boardView: props => {
    const groups = checklist.safeParse(props.task.view.data).data?.groups;

    return (
      <Board
        {...props}
        entries={groups?.map(group => group.title)}
        icon={ListChecks}
        label={resultCopy(`stages`, { count: groups?.length ?? 0 })}
      />
    );
  },
  composer: PlanBrief,
  detailView: PlanDetail,
  icon: ListChecks,
  manifest: plan,
  shortName: { en: `Plans`, ru: `Планы` },
});
