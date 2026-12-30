/* eslint-disable no-duplicate-imports */
/* eslint-disable @typescript-eslint/no-magic-numbers */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-promise-reject */
/* eslint-disable unicorn/prefer-export-from */
import type { AgentToolGroup } from "@snappy/agent";
import type { TaskPluginContext } from "@snappy/tasks";

import { Agent, AgentTool } from "@snappy/agent";
import { AiModels } from "@snappy/ai";
import { lstat, mkdir, readdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { z } from "zod";

import { collaborationTools, workPlanTool } from "./Delegation";
import { createSearchBudget } from "./SearchBudget.state";

export * from "./Contract";

export { createDocumentPublisher, createResultPublisher } from "./ResultPublisher";

export type { StructuredPrompt } from "@snappy/core";

export { Agent, AgentTool, AiModels, z };

const assertInside = (root: string, target: string) => {
  const path = relative(root, target);
  if (path === `..` || path.startsWith(`..${sep}`) || isAbsolute(path)) {
    throw new Error(`path is outside project`);
  }
};

const safePath = (root: string, child: string) => {
  const target = resolve(root, child);
  assertInside(root, target);

  return target;
};

const missingPath = (error: unknown) => error instanceof Error && `code` in error && error.code === `ENOENT`;

const workspacePath = async (root: string, child: string) => {
  const target = safePath(root, child);
  const canonicalRoot = await realpath(root);
  const parts = relative(root, target).split(sep).filter(Boolean);

  const walk = async (parent: string, index: number): Promise<string> => {
    const part = parts[index];
    if (part === undefined) {
      return parent;
    }
    const path = safePath(parent, part);

    const exists = await lstat(path).then(
      () => true,
      (error: unknown) => {
        if (missingPath(error)) {
          return false;
        }
        throw error;
      },
    );
    if (!exists) {
      return safePath(parent, parts.slice(index).join(sep));
    }

    // A dangling link exists to lstat but realpath cannot resolve its target.
    const next = await realpath(path);
    assertInside(canonicalRoot, next);

    return walk(next, index + 1);
  };

  return walk(canonicalRoot, 0);
};

const runCommand = async (cwd: string, command: string) => {
  const shell = process.platform === `win32` ? (process.env[`ComSpec`] ?? `cmd.exe`) : `/bin/sh`;
  const args = process.platform === `win32` ? [`/d`, `/s`, `/c`, command] : [`-c`, command];

  const allowedEnv = [
    `PATH`,
    `Path`,
    `SystemRoot`,
    `ComSpec`,
    `WINDIR`,
    `PROGRAMFILES`,
    `PROGRAMFILES(X86)`,
    `PROGRAMDATA`,
    `PATHEXT`,
    `OS`,
    `HOMEDRIVE`,
    `HOMEPATH`,
    `USERNAME`,
    `PROCESSOR_ARCHITECTURE`,
    `HOME`,
    `USERPROFILE`,
    `TEMP`,
    `TMP`,
    `APPDATA`,
    `LOCALAPPDATA`,
    `SHELL`,
    `LANG`,
    `LC_ALL`,
  ];

  const env = Object.fromEntries(
    allowedEnv.flatMap(key => {
      const value = process.env[key];

      return value === undefined ? [] : [[key, value]];
    }),
  );

  const proc = Bun.spawn([shell, ...args], { cwd, env, stderr: `pipe`, stdout: `pipe`, timeout: 120_000 });

  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  const output = [stdout, stderr].filter(Boolean).join(`\n`).trim();
  const slice = output.length > 12_000 ? `${output.slice(0, 12_000)}\n…` : output;
  const timedOut = proc.killed;

  return `exit=${timedOut ? `timeout` : exitCode}\n${slice}`;
};

export type WorkspaceCheckSummary = {
  code?: number;
  kind: WorkspaceCheckKind;
  name: string;
  status: WorkspaceCheckStatus;
};

type WorkspaceCheckKind = `build` | `lint` | `test` | `types`;

type WorkspaceCheckStatus = `failed` | `passed` | `timeout` | `unknown`;

const checkNames = { build: `Сборка`, lint: `Линт`, test: `Тесты`, types: `Типы` } as const;

const commandTokens = (command: string) =>
  command
    .trim()
    .split(/\s+/u)
    .filter(token => token !== `` && !/^[A-Z_a-z]\w*=/u.test(token))
    .map(token => token.replaceAll(`\\`, `/`).split(`/`).at(-1)?.toLowerCase() ?? ``)
    .filter(token => token !== ``);

const scriptKind = (script: string | undefined): undefined | WorkspaceCheckKind => {
  if (script === undefined) {
    return undefined;
  }
  if (script === `test` || script.startsWith(`test:`)) {
    return `test`;
  }
  if ([`eslint`, `lint`, `stylelint`].includes(script)) {
    return `lint`;
  }
  if ([`tsc`, `typecheck`, `types`].includes(script)) {
    return `types`;
  }
  if (script === `build`) {
    return `build`;
  }

  return undefined;
};

const packageKind = (nested: readonly string[]): undefined | WorkspaceCheckKind => {
  const [, action] = nested;
  const kind = ([`build`, `lint`, `test`] as const).find(item => item === action);
  if (kind !== undefined) {
    return kind;
  }
  if (action === `run`) {
    return scriptKind(nested[2]);
  }

  return undefined;
};

const toolKind = (tool: string, nested: readonly string[]): undefined | WorkspaceCheckKind => {
  if ([`jest`, `mocha`, `pytest`, `vitest`].includes(tool)) {
    return `test`;
  }
  if (tool === `tsc`) {
    return nested.includes(`-b`) || nested.includes(`--build`) ? `build` : `types`;
  }
  if ([`eslint`, `stylelint`].includes(tool)) {
    return `lint`;
  }
  if (tool === `biome` && [`check`, `lint`].includes(nested[1] ?? ``)) {
    return `lint`;
  }
  if ([`bun`, `npm`, `pnpm`, `yarn`].includes(tool)) {
    return packageKind(nested);
  }

  return undefined;
};

const recognizeCheck = (command: string): undefined | { kind: WorkspaceCheckKind; name: string } => {
  const words = commandTokens(command);
  const [head] = words;
  if (head === undefined) {
    return undefined;
  }
  const nested = head === `bunx` || head === `npx` ? words.slice(1) : words;
  const [tool] = nested;
  if (tool === undefined) {
    return undefined;
  }
  const kind = toolKind(tool, nested);
  if (kind === undefined) {
    return undefined;
  }

  return { kind, name: checkNames[kind] };
};

const exitOf = (output: string | undefined) => {
  if (output === undefined) {
    return { code: undefined, timeout: false };
  }
  if (/^exit=timeout(?:\n|$)/u.test(output)) {
    return { code: undefined, timeout: true };
  }
  const match = /^exit=(?<code>-?\d+)(?:\n|$)/u.exec(output);
  const code = match?.groups?.[`code`];
  if (code === undefined) {
    return { code: undefined, timeout: false };
  }

  return { code: Number(code), timeout: false };
};

const summarizeCheck = (command: string, output: string | undefined): undefined | WorkspaceCheckSummary => {
  const recognized = recognizeCheck(command);
  if (recognized === undefined) {
    return undefined;
  }
  const exit = exitOf(output);
  if (exit.timeout) {
    return { kind: recognized.kind, name: recognized.name, status: `timeout` };
  }
  if (exit.code === undefined) {
    return { kind: recognized.kind, name: recognized.name, status: `unknown` };
  }
  if (exit.code === 0) {
    return { code: 0, kind: recognized.kind, name: recognized.name, status: `passed` };
  }

  return { code: exit.code, kind: recognized.kind, name: recognized.name, status: `failed` };
};

export const formatChecks = (checks: readonly WorkspaceCheckSummary[]): string =>
  checks
    .map(check =>
      check.status === `timeout`
        ? `${check.name}: таймаут`
        : check.status === `unknown` || check.code === undefined
          ? `${check.name}: нет кода`
          : check.status === `passed` && check.code === 0
            ? `${check.name}: код 0`
            : `${check.name}: ошибка, код ${check.code}`,
    )
    .join(`\n`);

export const Workspace = {
  list: async (root: string, path: string) => {
    const dir = await workspacePath(root, path);
    const rows = await readdir(dir, { withFileTypes: true });

    return rows
      .filter(row => ![`.git`, `.next`, `coverage`, `dist`, `node_modules`].includes(row.name))
      .slice(0, 300)
      .map(row => `${row.isDirectory() ? `[dir] ` : ``}${path === `` ? `` : `${path}/`}${row.name}`)
      .join(`\n`);
  },
  read: async (root: string, path: string) => {
    const content = await readFile(await workspacePath(root, path), `utf8`);

    return content.length > 80_000 ? `${content.slice(0, 80_000)}\n…` : content;
  },
  run: runCommand,
  safePath,
  write: async (root: string, path: string, content: string) => {
    const file = await workspacePath(root, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content, `utf8`);

    return `Файл ${path} сохранён (${content.length} символов).`;
  },
};

const askHumanTool = (context: TaskPluginContext) =>
  AgentTool({
    description: `Задать один короткий вопрос пользователю. Используй только если без ответа результат будет неверным.`,
    execute: async input => context.askHuman(input.question, input.options),
    inputSchema: z.object({ options: z.array(z.string()).max(6).optional(), question: z.string().min(1).max(600) }),
  });

const imageTool = (context: TaskPluginContext) =>
  AgentTool({
    description: `Сгенерировать изображение по подробному описанию. Используй для открыток, иллюстраций, постеров и других визуальных результатов.`,
    execute: async input => {
      await context.setView({ detail: input.prompt, kind: `progress`, progress: 0.4, title: `Генерирую изображение` });
      const { url } = await context.generateImage({ caption: input.caption, prompt: input.prompt, title: input.title });
      await context.setView({
        kind: `image`,
        text: input.caption ?? input.prompt,
        title: input.title ?? `Изображение`,
        url,
      });

      return `Изображение создано и показано пользователю. ${input.caption ?? ``}`;
    },
    inputSchema: z.object({
      caption: z.string().max(500).optional(),
      prompt: z.string().min(1).max(4000),
      title: z.string().max(120).optional(),
    }),
  });

export const createAssistantTools = (context: TaskPluginContext): AgentToolGroup => {
  const takeSearch = createSearchBudget(2);

  return {
    ask_human: askHumanTool(context),
    ...collaborationTools(context),
    image_generate: imageTool(context),
    update_plan: workPlanTool(context),
    web_search: AgentTool({
      description: `Найти актуальную информацию в интернете. Возвращает краткие факты и ссылки на источники. Используй для фильмов, новостей, цен и проверки фактов. Делай один точный запрос вместо нескольких.`,
      execute: async input => {
        if (!takeSearch()) {
          return `Лимит веб-поиска на этот запуск исчерпан. Ответь по уже полученным данным.`;
        }

        return context.webSearch(input.query);
      },
      inputSchema: z.object({ query: z.string().min(1).max(1000) }),
    }),
  };
};

export const createProjectTools = (
  context: TaskPluginContext,
  root: string,
  onChanged: (path: string) => void,
  onCheck?: (summary: WorkspaceCheckSummary) => void,
): AgentToolGroup => ({
  ask_human: askHumanTool(context),
  ...collaborationTools(context),
  image_generate: imageTool(context),
  list: AgentTool({
    description: `Показать файлы и папки проекта. Используй относительный путь, например "." или "src".`,
    execute: async input => Workspace.list(root, input.path),
    inputSchema: z.object({ path: z.string().default(``) }),
  }),
  read: AgentTool({
    description: `Прочитать файл проекта. Путь относительный. Используй перед изменением файла.`,
    execute: async input => Workspace.read(root, input.path),
    inputSchema: z.object({ path: z.string().min(1) }),
  }),
  run: AgentTool({
    description: `Выполнить команду в корне проекта и вернуть stdout/stderr. Используй для установки зависимостей, сборки, тестов и проверки результата.`,
    execute: async input => {
      const output = await Workspace.run(root, input.command).then(
        value => value,
        (error: unknown) => {
          const summary = summarizeCheck(input.command, undefined);
          if (summary !== undefined) {
            onCheck?.(summary);
          }
          throw error;
        },
      );

      const summary = summarizeCheck(input.command, output);
      if (summary !== undefined) {
        onCheck?.(summary);
      }

      return output;
    },
    inputSchema: z.object({ command: z.string().min(1).max(2000) }),
  }),
  write: AgentTool({
    description: `Записать файл проекта. Указывай полное содержимое файла. Создаёт папки при необходимости.`,
    execute: async input => {
      const result = await Workspace.write(root, input.path, input.content);
      onChanged(input.path);

      return result;
    },
    inputSchema: z.object({ content: z.string(), path: z.string().min(1) }),
  }),
});
