/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* eslint-disable no-await-in-loop */
/* eslint-disable unicorn/prefer-string-repeat */
import type { ChildProcess } from "node:child_process";

import { _, Table } from "@snappy/core";
import { Console, Terminal } from "@snappy/node";
import { availableParallelism } from "node:os";
import path from "node:path";

import type { RunResult as RawRunResult } from "./Command";

import { childNames, type CommandName, CommandRegistry, definitionOf } from "./CommandRegistry";
import { Layout, type TreeConnector } from "./Layout";
import { Matrix } from "./Matrix";
import { Schedule } from "./Schedule";

const repoRoot = path.resolve(import.meta.dirname, `..`, `..`, `..`);
const rootConnector = Layout.treeConnector(0, 1);

type Failure = { message: string; name: string; raw: RawRunResult };

type MatrixView = ReturnType<typeof Matrix.open>;

type RunResult = { exitCode: number; failed: number; message: string };

type Runtime = {
  failures: Failure[];
  locks: ReturnType<typeof Schedule.locks>;
  matrix?: MatrixView;
  pool: ReturnType<typeof Schedule.pool>;
  serial: boolean;
};

type TreeContext = { connector: TreeConnector; prefix: string };

const treeLine = (prefix: string, connector: TreeConnector, label: string) => {
  Console.logLine(`${prefix}${connector}─ ${Terminal.cyan(label)}`);
};

const outcome = (raw: RawRunResult): { exitCode: number; message: string } => {
  const exitCode = _.isObject(raw) ? raw.exitCode : raw;

  const message =
    _.isObject(raw) && `message` in raw
      ? raw.message
      : _.isObject(raw) && `stderr` in raw
        ? [raw.stderr, raw.stdout].filter(Boolean).join(`\n`).trim()
        : ``;

  return { exitCode, message };
};

const ok = (): RunResult => ({ exitCode: 0, failed: 0, message: `` });
const fail = (message: string, failed = 1): RunResult => ({ exitCode: 1, failed, message });

const combine = (results: readonly RunResult[]): RunResult => {
  const failed = results.filter(result => result.exitCode !== 0);

  return failed.length === 0
    ? ok()
    : fail(
        failed
          .map(result => result.message)
          .filter(Boolean)
          .join(`\n\n`),
        failed.reduce((count, result) => count + result.failed, 0),
      );
};

const printFailure = (name: string, raw: RawRunResult, message: string) => {
  const header = `${Terminal.red(`❌ Error running command `)}${Terminal.cyan(name)}.`;

  if (_.isObject(raw) && `stderr` in raw) {
    Console.error(`\n${header}\n\n`);
    if (raw.stderr.length > 0) {
      Console.error(raw.stderr);
    }
    if (raw.stdout.length > 0) {
      Console.log(raw.stdout);
    }
  } else if (message !== ``) {
    const text = _.isObject(raw) && `red` in raw && raw.red === true ? Terminal.red(message) : message;
    Console.error(`\n${header}\n\n${text}\n`);
  }
};

const printFailures = (failures: readonly Failure[]) => {
  for (const failure of failures) {
    printFailure(failure.name, failure.raw, failure.message);
  }
};

const locksOf = (name: CommandName) => {
  const definition = definitionOf(name);

  return definition !== undefined && `locks` in definition ? (definition.locks ?? []) : [];
};

const withSlot = async <T>(name: CommandName, runtime: Runtime, work: () => Promise<T>): Promise<T> => {
  if (runtime.serial) {
    return work();
  }

  const held = locksOf(name);
  const [lock] = held;
  if (lock !== undefined) {
    runtime.matrix?.blocked(name, lock);
  }
  const release = await runtime.locks.acquire(held);
  runtime.matrix?.slot(name);
  await runtime.pool.acquire();
  runtime.matrix?.running(name);

  return work().finally(() => {
    runtime.pool.release();
    release();
  });
};

type RunLeafOptions = {
  backgroundProcesses: ChildProcess[];
  context: TreeContext;
  mcp: boolean;
  runtime: Runtime;
  verbose: boolean;
  withoutTree?: boolean;
};

const skipLeafTiming = (name: CommandName) => name === `server:frontend:dev`;

const runLeaf = async (root: string, name: CommandName, options: RunLeafOptions): Promise<RunResult> => {
  const { backgroundProcesses, context, mcp, runtime, verbose, withoutTree } = options;
  const definition = definitionOf(name);
  if (definition === undefined) {
    return fail(`Unknown command: ${name}`);
  }
  if (!(`run` in definition)) {
    return fail(`Unknown: ${name}`);
  }

  const { label, run } = definition;
  const capture = !verbose || mcp;
  const quiet = runtime.matrix !== undefined;
  const prefix = withoutTree === true ? `` : `${context.prefix}${context.connector}─ `;
  const watch = !mcp && !verbose && !quiet ? Matrix.watch({ label, live: process.stdout.isTTY, prefix }) : undefined;

  return withSlot(name, runtime, async () => {
    const start = _.now();

    const raw = await Promise.resolve()
      .then(async () => run(root, { backgroundProcesses, capture, mcp, name, verbose }))
      .catch((error: unknown) => ({
        exitCode: 1,
        message: error instanceof Error ? error.message : String(error),
        red: true,
      }));

    const { exitCode, message } = outcome(raw);
    const seconds = Math.round((_.now() - start) / _.second);

    if (runtime.matrix === undefined) {
      watch?.stop(exitCode, skipLeafTiming(name) ? undefined : seconds);
    } else {
      runtime.matrix.finish(name, exitCode, seconds);
    }

    if (exitCode !== 0) {
      if (!mcp && quiet) {
        runtime.failures.push({ message, name, raw });
      } else if (!mcp) {
        printFailure(name, raw, message);
      }
    }

    const detail = message === `` ? `${name} failed.` : `${name}\n${message}`;

    return exitCode === 0 ? ok() : fail(quiet || mcp ? detail : message);
  });
};

type RunNodeOptions = {
  backgroundProcesses: ChildProcess[];
  context: TreeContext;
  isRoot?: boolean;
  mcp?: boolean;
  runtime: Runtime;
  verbose: boolean;
};

const runNode = async (root: string, name: CommandName, options: RunNodeOptions): Promise<RunResult> => {
  const { backgroundProcesses, context, isRoot, mcp = false, runtime, verbose } = options;
  const definition = definitionOf(name);
  if (definition === undefined) {
    return fail(`Unknown command: ${name}`);
  }

  if (`run` in definition) {
    return runLeaf(root, name, { backgroundProcesses, context, mcp, runtime, verbose, withoutTree: isRoot === true });
  }

  const { children, label } = definition;
  const parallel = definition.parallel === true && !runtime.serial;
  const nested = runtime.matrix !== undefined;

  if (!mcp && isRoot !== true && !verbose && !nested) {
    treeLine(context.prefix, context.connector, label);
  }

  const childPrefix = Layout.treeChildPrefix(context.prefix, context.connector);
  const childIndent = isRoot === true ? context.prefix : childPrefix;
  const names = childNames(children);
  const launchMatrix = parallel && runtime.matrix === undefined && !mcp && !verbose;
  const failures: Failure[] = [];

  const matrix = launchMatrix
    ? Matrix.open({ live: process.stdout.isTTY, rows: Matrix.rowsOf(name, childIndent, context.connector, true) })
    : runtime.matrix;

  if (launchMatrix) {
    matrix?.start();
  }

  const nextRuntime: Runtime = launchMatrix ? { ...runtime, failures, matrix } : runtime;

  if (parallel) {
    const results = await Promise.all(
      names.map(async (child, index) =>
        runNode(root, child, {
          ...options,
          context: { connector: Layout.treeConnector(index, names.length), prefix: childIndent },
          runtime: nextRuntime,
        }),
      ),
    ).finally(() => {
      if (launchMatrix) {
        matrix?.stop();
        printFailures(failures);
      }
    });

    return combine(results);
  }

  for (const [index, child] of names.entries()) {
    const childConnector = Layout.treeConnector(index, names.length);

    const result = await runNode(root, child, {
      ...options,
      context: { connector: childConnector, prefix: childIndent },
      runtime: nextRuntime,
    });

    if (result.exitCode !== 0) {
      return result;
    }
  }

  return ok();
};

const resolveCommand = (name: string): { error: string; ok: false } | { name: CommandName; ok: true } => {
  const unknown = name;

  return CommandRegistry.some(command => command.name === name)
    ? { name, ok: true }
    : { error: `Unknown command: ${unknown}`, ok: false };
};

const run = async (
  root: string,
  name: CommandName,
  { mcp, verbose: verboseOpt }: { mcp?: boolean; verbose?: boolean } = {},
) => {
  const definition = definitionOf(name);
  if (definition === undefined) {
    return { exitCode: 1, failed: 1, message: `Unknown command: ${name}` };
  }

  const verbose = verboseOpt ?? (mcp === true || (`interactive` in definition && definition.interactive === true));
  const isMcp = mcp === true;
  const serial = verbose && !isMcp;
  const start = _.now();
  const withTree = !(`run` in definition) && childNames(definition.children).length > 0;
  const backgroundProcesses: ChildProcess[] = [];
  const failures: Failure[] = [];

  const runtime: Runtime = {
    failures,
    locks: Schedule.locks(),
    pool: Schedule.pool(Math.max(1, availableParallelism())),
    serial,
  };

  const rootParallel = !(`run` in definition) && definition.parallel === true && !serial;

  const matrix =
    rootParallel && !isMcp && !verbose
      ? Matrix.open({
          description: definition.description,
          live: process.stdout.isTTY,
          rows: Matrix.rowsOf(name, ``, rootConnector, true),
          title: definition.label,
        })
      : undefined;

  if (!isMcp && !verbose && withTree && matrix === undefined) {
    Console.log(`\n`);
    Console.logLine(Terminal.cyan(definition.label));
  }
  matrix?.start();

  const result = await runNode(root, name, {
    backgroundProcesses,
    context: { connector: rootConnector, prefix: `` },
    isRoot: true,
    mcp,
    runtime: { ...runtime, matrix },
    verbose,
  }).finally(() => {
    matrix?.stop();
    if (!isMcp && matrix !== undefined) {
      printFailures(failures);
    }
  });

  if (result.exitCode === 0 && backgroundProcesses.length > 0 && !isMcp) {
    await new Promise<void>(resolve => {
      const cleanup = () => {
        for (const proc of backgroundProcesses) {
          proc.kill(`SIGTERM`);
        }
        resolve();
      };
      process.on(`SIGINT`, cleanup);
      process.on(`SIGTERM`, cleanup);
    });
  }

  if (!isMcp && !verbose && result.exitCode === 0) {
    const seconds = Math.round((_.now() - start) / _.second);
    Console.log(`\n✅ Done in ${Terminal.green(`${seconds}s`)}\n`);
  }

  if (!isMcp && !verbose && result.exitCode !== 0 && result.failed > 0 && (rootParallel || result.failed > 1)) {
    const seconds = Math.round((_.now() - start) / _.second);
    Console.log(`\n❌ Failed in ${Terminal.red(`${seconds}s`)} · ${result.failed}\n`);
  }

  const message = result.exitCode === 0 && result.message === `` ? `${name} ok.` : result.message;

  return { ...result, message };
};

const formatCommandsHelp = () => {
  const rows = [
    [Terminal.bold(Terminal.cyan(`Command`)), Terminal.bold(`Description`)],
    ...CommandRegistry.map(command => [Terminal.cyan(command.name), command.description]),
  ];

  return Table.format(rows)
    .split(`\n`)
    .map(line => `  ${line}`)
    .join(`\n`);
};

export const Runner = { formatCommandsHelp, repoRoot, resolveCommand, run };
