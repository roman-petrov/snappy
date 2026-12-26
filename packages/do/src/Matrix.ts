/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-let */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable unicorn/prefer-string-repeat */
import { _, Unicode } from "@snappy/core";
import { Console, Terminal } from "@snappy/node";

import { childNames, type CommandName, definitionOf } from "./CommandRegistry";
import { Layout, type TreeConnector } from "./Layout";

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

const rowsOf = (name: CommandName, prefix: string, connector: TreeConnector, isRoot: boolean): readonly Row[] => {
  const definition = definitionOf(name);
  if (definition === undefined) {
    return [];
  }

  if (`run` in definition) {
    return [{ connector, id: name, kind: `leaf`, label: definition.label, prefix }];
  }

  const header: readonly Row[] = isRoot
    ? []
    : [{ connector, id: name, kind: `composite`, label: definition.label, prefix }];

  const childPrefix = isRoot ? prefix : Layout.treeChildPrefix(prefix, connector);
  const names = childNames(definition.children);

  return [
    ...header,
    ...names.flatMap((child, index) => rowsOf(child, childPrefix, Layout.treeConnector(index, names.length), false)),
  ];
};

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

const watch = ({ label, live, prefix }: { label: string; live: boolean; prefix: string }) => {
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

  const stop = (exitCode: number, seconds: number | undefined) => {
    if (timer !== undefined) {
      clearInterval(timer);
    }
    const mark = exitCode === 0 ? Terminal.green(`✔`) : Terminal.red(`✖`);
    const statusLabel = exitCode === 0 ? Terminal.cyan(label) : Terminal.red(label);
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
  rows,
  title,
}: {
  description?: string;
  live: boolean;
  rows: readonly Row[];
  title?: string;
}) => {
  const statuses = new Map<string, Status>(
    rows.filter(row => row.kind === `leaf`).map(row => [row.id, { kind: `queued` }]),
  );

  const openedAt = _.now();

  const leafBases = rows
    .filter(row => row.kind === `leaf`)
    .map(row => leafBase(rowPrefix(row), row.label, { kind: `queued` }));

  const tailColumn = Layout.maxWidth(leafBases) + tailGap;
  let painted = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  let closed = false;
  let last = ``;

  const restore = () => {
    if (live) {
      Console.log(show);
    }
  };

  const summaryContent = () => {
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

  const dashboardLines = () => {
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
            summary: summaryContent(),
            title,
          });

    return panelLines.length === 0 ? rowLines : panelLines;
  };

  const paint = () => {
    if (!live || closed) {
      return;
    }

    const lines = dashboardLines();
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

  const set = (id: string, status: Status) => {
    statuses.set(id, status);
    paint();
  };

  const start = () => {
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
    if (live && !closed) {
      paint();
      restore();
      process.off(`exit`, restore);
    } else if (!live && !closed && title !== undefined) {
      Console.log(`\n${dashboardLines().join(`\n`)}\n`);
    }
    closed = true;
  };

  const blocked = (id: string, lock: string) => {
    set(id, { kind: `blocked`, lock });
  };

  const slot = (id: string) => {
    set(id, { kind: `slot` });
  };

  const running = (id: string) => {
    set(id, { kind: `running`, start: _.now() });
  };

  const finish = (id: string, exitCode: number, seconds: number) => {
    const status: Status = exitCode === 0 ? { kind: `ok`, seconds } : { kind: `fail`, seconds };
    statuses.set(id, status);
    if (live) {
      paint();
    } else if (title === undefined) {
      const row = rows.find(item => item.id === id);
      if (row !== undefined) {
        Console.logLine(leafLine(``, row.label, status));
      }
    }
  };

  return { blocked, finish, running, slot, start, stop };
};

export const Matrix = { open, rowsOf, watch };
