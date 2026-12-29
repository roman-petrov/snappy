/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable unicorn/prefer-string-repeat */
import { _, Unicode } from "@snappy/core";
import { Console, Terminal } from "@snappy/node";

import type { CommandName } from "./CommandRegistry";
import type { WorkflowSnapshot, WorkflowStep } from "./Workflow";
import type { WorkflowProgress } from "./WorkflowProgress";

import { Layout, type TreeConnector } from "./Layout";
import { type WorkflowNode, WorkflowTree } from "./WorkflowTree";

const ellipsis = `…`;
const hide = `${Unicode.escape}[?25l`;
const show = `${Unicode.escape}[?25h`;
const eraseEol = `${Unicode.escape}[K`;
const syncOn = `${Unicode.escape}[?2026h`;
const syncOff = `${Unicode.escape}[?2026l`;
const frames = [`⠋`, `⠙`, `⠹`, `⠸`, `⠼`, `⠴`, `⠦`, `⠧`, `⠇`, `⠏`] as const;
const spinMs = 80;
const summaryBarWidth = 22;
const secondsPerMinute = 60;
const defaultColumns = 100;
const durationWidth = 4;
const tailGap = 2;

type Row = { connector: TreeConnector; id: string; kind: `composite` | `leaf`; label: string; prefix: string };

type Status =
  | { kind: `blocked`; lock: string }
  | { kind: `fail`; seconds: number }
  | { kind: `ok`; seconds: number }
  | { kind: `queued` }
  | { kind: `running`; start: number }
  | { kind: `slot` };

const kindKey = {
  blocked: `blocked`,
  fail: `fail`,
  ok: `ok`,
  queued: `queued`,
  running: `running`,
  slot: `slot`,
} as const;

const rowsOfNode = (node: WorkflowNode, prefix: string, connector: TreeConnector, isRoot: boolean): readonly Row[] => {
  if (node.kind === `leaf`) {
    return [{ connector, id: node.name, kind: `leaf`, label: node.label, prefix }];
  }

  const header: readonly Row[] = isRoot
    ? []
    : [{ connector, id: node.name, kind: `composite`, label: node.label, prefix }];

  const childPrefix = isRoot ? prefix : Layout.treeChildPrefix(prefix, connector);

  return [
    ...header,
    ...node.children.flatMap((child, index) =>
      rowsOfNode(child, childPrefix, Layout.treeConnector(index, node.children.length), false),
    ),
  ];
};

const rowsOf = (name: CommandName, prefix: string, connector: TreeConnector, isRoot: boolean): readonly Row[] => {
  const node = WorkflowTree.nodeOf(name);

  return node === undefined ? [] : rowsOfNode(node, prefix, connector, isRoot);
};

const statusOf = (step: undefined | WorkflowStep): Status => {
  if (step?.status === `blocked`) {
    return { kind: `blocked`, lock: step.lock ?? `` };
  }
  if (step?.status === `ok`) {
    return { kind: `ok`, seconds: step.seconds ?? 0 };
  }
  if (step?.status === `fail`) {
    return { kind: `fail`, seconds: step.seconds ?? 0 };
  }
  if (step?.status === `running`) {
    return { kind: `running`, start: step.startedAt ?? _.now() };
  }
  if (step?.status === `slot`) {
    return { kind: `slot` };
  }

  return { kind: `queued` };
};

const statusesOf = (snapshot: WorkflowSnapshot) =>
  new Map<string, Status>(snapshot.steps.map(step => [step.id, statusOf(step)]));

const secondsOf = (start: number) => Math.round((_.now() - start) / _.second);
const frame = () => frames[Math.floor(_.now() / spinMs) % frames.length] ?? `⠋`;

const markOf = (status: Status) => {
  if (status.kind === `ok`) {
    return `${Terminal.green(`✔`)} `;
  }
  if (status.kind === `fail`) {
    return `${Terminal.red(`✖`)} `;
  }
  if (status.kind === `running`) {
    return `${Terminal.cyan(frame())} `;
  }
  if (status.kind === `blocked`) {
    return `${Terminal.yellow(`⊘`)} `;
  }
  if (status.kind === `slot`) {
    return `${Terminal.yellow(`◌`)} `;
  }

  return `${Terminal.dim(`○`)} `;
};

const durationCell = (seconds: number) => {
  const text = `${seconds}s`;
  const padding = ` `.repeat(Math.max(0, durationWidth - Layout.visibleWidth(text)));

  return `${padding}${Terminal.dim(text)}`;
};

const tailOf = (status: Status, aligned = false) => {
  if (status.kind === `running`) {
    const seconds = secondsOf(status.start);

    return aligned ? durationCell(seconds) : Terminal.dim(`${seconds}s`);
  }
  if (status.kind === `ok` || status.kind === `fail`) {
    return aligned ? durationCell(status.seconds) : Terminal.dim(`${status.seconds}s`);
  }
  if (status.kind === `blocked`) {
    return Terminal.yellow(status.lock);
  }
  if (status.kind === `slot`) {
    return Terminal.yellow(`waiting`);
  }

  return ``;
};

const labelOf = (label: string, status: Status) => {
  if (status.kind === `fail`) {
    return Terminal.red(label);
  }
  if (status.kind === `queued`) {
    return Terminal.dim(label);
  }
  if (status.kind === `ok`) {
    return Terminal.cyan(label);
  }

  return Terminal.bold(Terminal.cyan(label));
};

const leafBase = (prefix: string, label: string, status: Status) =>
  `${prefix}${markOf(status)}${labelOf(label, status)}${ellipsis}`;

const leafLine = (prefix: string, label: string, status: Status, column?: number) => {
  const base = leafBase(prefix, label, status);
  const tail = tailOf(status, column !== undefined);

  if (tail === ``) {
    return base;
  }

  return column === undefined ? `${base} ${tail}` : Layout.alignTail(base, tail, column);
};

const rowPrefix = (row: Row) => Terminal.dim(`${row.prefix}${row.connector}─ `);

const lineOf = (row: Row, status: Status | undefined, column: number) => {
  const prefix = rowPrefix(row);

  return row.kind === `leaf`
    ? leafLine(prefix, row.label, status ?? { kind: `queued` }, column)
    : `${prefix}${Terminal.bold(Terminal.cyan(row.label))}`;
};

const columns = () => {
  const value = process.stdout.columns;

  return value > 0 ? value : defaultColumns;
};

const progressBar = (done: number, total: number, tone: (text: string) => string) => {
  const ratio = total === 0 ? 0 : _.clamp(done / total, 0, 1);
  const filled = ratio === 0 ? 0 : Math.max(1, Math.round(ratio * summaryBarWidth));

  return `${tone(`█`.repeat(Math.min(summaryBarWidth, filled)))}${Terminal.dim(`░`.repeat(Math.max(0, summaryBarWidth - filled)))}`;
};

const clockOf = (started: number) => {
  const total = Math.max(0, Math.floor((_.now() - started) / _.second));
  const minutes = Math.floor(total / secondsPerMinute);
  const seconds = total % secondsPerMinute;

  return `${minutes}:${String(seconds).padStart(2, `0`)}`;
};

const watch = ({
  id,
  label,
  live,
  prefix,
  progress,
  showSeconds,
}: {
  id: string;
  label: string;
  live: boolean;
  prefix: string;
  progress: WorkflowProgress;
  showSeconds: boolean;
}) => {
  let timer: ReturnType<typeof setInterval> | undefined;
  const started = _.now();

  const paint = (status: Status, newline: boolean) => {
    const line = leafLine(prefix, label, status);
    if (live) {
      Console.log(`\r${line}${eraseEol}${newline ? `\n` : ``}`);
    } else if (newline) {
      Console.logLine(line);
    }
  };

  if (live) {
    paint({ kind: `running`, start: started }, false);
    timer = setInterval(() => {
      paint({ kind: `running`, start: started }, false);
    }, spinMs);
  }

  const stop = () => {
    if (timer !== undefined) {
      clearInterval(timer);
    }
    const step = progress.snapshot().steps.find(item => item.id === id);
    const failed = step?.status === `fail`;
    const seconds = showSeconds && (step?.status === `ok` || failed) ? step.seconds : undefined;
    const mark = failed ? Terminal.red(`✖`) : Terminal.green(`✔`);
    const statusLabel = failed ? Terminal.red(label) : Terminal.cyan(label);
    const time = seconds === undefined ? `` : ` ${Terminal.dim(`${seconds}s`)}`;
    const line = `${prefix}${mark} ${statusLabel}${ellipsis}${time}`;
    if (live) {
      Console.log(`\r${line}${eraseEol}\n`);
    } else {
      Console.logLine(line);
    }
  };

  return { stop };
};

const open = ({
  description,
  live,
  progress,
  rows,
  title,
}: {
  description?: string;
  live: boolean;
  progress: WorkflowProgress;
  rows: readonly Row[];
  title?: string;
}) => {
  const openedAt = _.now();

  const leafBases = rows
    .filter(row => row.kind === `leaf`)
    .map(row => leafBase(rowPrefix(row), row.label, { kind: `queued` }));

  const tailColumn = Layout.maxWidth(leafBases) + tailGap;
  let painted = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let closed = false;
  let last = ``;
  let started = false;
  let snapshot = progress.snapshot();

  const restore = () => {
    if (live) {
      Console.log(show);
    }
  };

  const summaryContent = (statuses: ReadonlyMap<string, Status>) => {
    const leaves = rows.filter(row => row.kind === `leaf`);
    const counts = { blocked: 0, fail: 0, ok: 0, queued: 0, running: 0, slot: 0 };
    for (const row of leaves) {
      const kind = statuses.get(row.id)?.kind ?? `queued`;
      counts[kindKey[kind]] += 1;
    }
    const total = leaves.length;
    const { blocked, fail: failed, ok, running, slot } = counts;
    const done = ok + failed;
    const waiting = blocked + slot;
    const complete = total > 0 && done === total;
    const percent = Math.round(_.percent(done, total));

    const mark =
      failed > 0
        ? Terminal.red(`✖`)
        : complete
          ? Terminal.green(`✔`)
          : done + running + waiting > 0
            ? Terminal.cyan(frame())
            : Terminal.dim(`○`);

    const tone = failed > 0 ? Terminal.red : complete ? Terminal.green : Terminal.cyan;

    const details = [
      ...(running > 0 ? [Terminal.cyan(`${running} running`)] : []),
      ...(waiting > 0 ? [Terminal.yellow(`${waiting} waiting`)] : []),
      ...(failed > 0 ? [Terminal.red(`${failed} failed`)] : []),
    ];

    const suffix = details.length === 0 ? `` : `  ${Terminal.dim(`·`)} ${details.join(` ${Terminal.dim(`·`)} `)}`;

    return `${mark} ${Terminal.bold(`${done}/${total}`)}  ${progressBar(done, total, tone)}  ${Terminal.bold(tone(`${percent}%`))}${suffix}`;
  };

  const dashboardLines = (statuses: ReadonlyMap<string, Status>) => {
    const rowLines = rows.map(row => lineOf(row, statuses.get(row.id), tailColumn));

    const panelLines =
      title === undefined
        ? []
        : Layout.panel({
            clock: clockOf(openedAt),
            description: description ?? ``,
            maxWidth: Math.max(1, columns()),
            rows: rowLines,
            styles: {
              border: Terminal.dim,
              clock: Terminal.dim,
              description: Terminal.dim,
              title: text => Terminal.bold(Terminal.cyan(text)),
            },
            summary: summaryContent(statuses),
            title,
          });

    return panelLines.length === 0 ? rowLines : panelLines;
  };

  const paint = () => {
    if (!live || closed || !started) {
      return;
    }

    const lines = dashboardLines(statusesOf(snapshot));
    const height = Math.max(lines.length, painted);
    const next = _.gen(height, index => `${lines[index] ?? ``}${eraseEol}`).join(`\n`);
    if (next === last) {
      return;
    }

    const move = painted > 0 ? `${Unicode.escape}[${painted}A` : ``;
    Console.log(`${syncOn}${move}${next}\n${syncOff}`);
    last = next;
    painted = height;
  };

  const printFinished = (previous: WorkflowSnapshot, next: WorkflowSnapshot) => {
    if (live || title !== undefined) {
      return;
    }
    const before = new Map(previous.steps.map(step => [step.id, step.status]));
    for (const step of next.steps) {
      const finished = step.status === `ok` || step.status === `fail`;
      if (before.get(step.id) !== step.status && finished) {
        const row = rows.find(item => item.id === step.id);
        if (row !== undefined) {
          Console.logLine(leafLine(``, row.label, statusOf(step)));
        }
      }
    }
  };

  const unsubscribe = progress.subscribe(() => {
    const next = progress.snapshot();
    printFinished(snapshot, next);
    snapshot = next;
    paint();
  });

  const start = () => {
    started = true;
    if (!live) {
      return;
    }
    if (title !== undefined) {
      Console.log(`\n`);
    }

    process.on(`exit`, restore);
    Console.log(hide);
    paint();
    timer = setInterval(paint, spinMs);
  };

  const stop = () => {
    if (timer !== undefined) {
      clearInterval(timer);
    }
    unsubscribe();
    if (live && !closed) {
      paint();
      restore();
      process.off(`exit`, restore);
    } else if (!live && !closed && title !== undefined) {
      Console.log(`\n${dashboardLines(statusesOf(snapshot)).join(`\n`)}\n`);
    }
    closed = true;
  };

  return { start, stop };
};

export const Matrix = { open, rowsOf, watch };
