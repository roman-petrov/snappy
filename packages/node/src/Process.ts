/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-promise-reject */
import type { Readable } from "node:stream";

import { _ } from "@snappy/core";
import { type ChildProcess, spawn as nodeSpawn } from "node:child_process";

export type Runner = `bun` | `npx`;

type ProcessEnv = Record<string, string | undefined>;

type SpawnOptions = { capture?: true; env?: ProcessEnv; silent?: boolean; stdio?: `ignore` | `inherit` | `pipe` };

type StdioTuple = [`ignore` | `inherit`, `ignore` | `inherit` | `pipe`, `ignore` | `inherit` | `pipe`];

const stdioInherit: StdioTuple = [`inherit`, `inherit`, `inherit`];
const stdioPipe: StdioTuple = [`ignore`, `pipe`, `pipe`];
const stdioSilent: StdioTuple = [`inherit`, `ignore`, `ignore`];

const toolArgv = (runner: Runner, tool: string, args: string[]) =>
  runner === `bun` ? [`bun`, `x`, tool, ...args] : [`npx`, tool, ...args];

const toolCommand = (runner: Runner, tool: string, args: string[]) =>
  runner === `bun` ? `bun x ${tool} ${args.join(` `)}` : `npx ${tool} ${args.join(` `)}`;

const spawnEnv = ({ env }: SpawnOptions): ProcessEnv | undefined =>
  env === undefined ? undefined : { ...process.env, ...env };

const readStream = async (stream: null | Readable): Promise<string> =>
  stream === null
    ? ``
    : new Promise((resolve, reject) => {
        const chunks: Buffer[] = [];
        stream.on(`data`, (chunk: Buffer) => {
          chunks.push(chunk);
        });
        stream.on(`end`, () => {
          resolve(Buffer.concat(chunks).toString(`utf8`));
        });
        stream.on(`error`, reject);
      });

const waitExit = async (proc: ChildProcess): Promise<number> =>
  new Promise((resolve, reject) => {
    if (proc.exitCode !== null || proc.signalCode !== null) {
      resolve(proc.exitCode ?? 1);

      return;
    }

    proc.once(`close`, (code: null | number) => {
      resolve(code ?? 0);
    });
    proc.once(`error`, reject);
  });

export type SpawnResult = { exitCode: number; stderr: string; stdout: string };

const exitCode = (result: number | SpawnResult) => (_.isObject(result) ? result.exitCode : result);

const waitOrCapture = async (proc: ChildProcess, capture: boolean): Promise<number | SpawnResult> => {
  const closed = waitExit(proc);

  if (capture && proc.stdout !== null && proc.stderr !== null) {
    const [stdout, stderr, code] = await Promise.all([readStream(proc.stdout), readStream(proc.stderr), closed]);

    return { exitCode: code, stderr, stdout };
  }

  return closed;
};

const spawn = async (
  cwd: string,
  argv: string[],
  { capture, env, silent, stdio: stdioOpt }: SpawnOptions = {},
): Promise<number | SpawnResult> => {
  const [exe, ...args] = argv;

  const stdio: StdioTuple =
    capture === true
      ? stdioPipe
      : silent === true
        ? stdioSilent
        : [stdioInherit[0], stdioOpt ?? `inherit`, stdioOpt ?? `inherit`];

  const proc = nodeSpawn(exe ?? ``, args, { cwd, env: spawnEnv({ env }), stdio });

  return waitOrCapture(proc, capture === true);
};

const spawnShell = async (
  cwd: string,
  command: string,
  { capture, env, silent }: SpawnOptions = {},
): Promise<number | SpawnResult> => {
  const stdio: StdioTuple = capture === true ? stdioPipe : silent === true ? stdioSilent : stdioInherit;
  const proc = nodeSpawn(command, [], { cwd, env: spawnEnv({ env }), shell: true, stdio });

  return waitOrCapture(proc, capture === true);
};

export const Process = { exitCode, spawn, spawnShell, toolArgv, toolCommand };
