/* eslint-disable no-await-in-loop */
/* eslint-disable no-continue */
/* eslint-disable functional/no-try-statements */
/* eslint-disable unicorn/try-complexity */
/* eslint-disable functional/no-let */
/* eslint-disable functional/immutable-data */
/* eslint-disable functional/no-expression-statements */
/* eslint-disable functional/no-loop-statements */
/* cspell:ignore unmatch */
import { _ } from "@snappy/core";
import { Directory, File, Process } from "@snappy/node";
import path from "node:path";

import type { CoderIgnore } from "./CoderIgnore";

export type GrepOutputMode = `content` | `count` | `files`;

export type WorkspaceConfig = { git?: (args: string[]) => Promise<number>; ignore: CoderIgnore; projectRoot: string };

type GrepMatchLine = { kind: `context` | `match`; line: number; path: string; text: string };

type SearchableFile = { absolute: string; relativePathPosix: string; text: string };

export const Workspace = ({ git, ignore, projectRoot }: WorkspaceConfig) => {
  const limits = {
    defaultReadChars: 48_000,
    defaultReadLines: 200,
    globMaxResults: 200,
    globPatternMaxChars: 4000,
    grepContextLimit: 3,
    grepMaxHitsDefault: 80,
    grepMaxHitsLimit: 500,
    grepPatternMaxChars: 4000,
    grepPreviewChars: 500,
    grepScanBatchSize: 16,
    listMaxEntries: 200,
    maxFileBytes: 900_000,
    maxReadChars: 120_000,
    maxReadLines: 2000,
    maxWriteChars: 1_500_000,
    minReadChars: 500,
  } as const;

  const globChars = /[*?[{]/u;
  const noisyDirectoryNames = new Set([`.git`, `node_modules`]);
  const rootResolved = path.resolve(projectRoot);

  const assertSafeRelativeScanPath = (relativePosix: string) => {
    const trimmed = relativePosix.trim().replaceAll(`\\`, `/`).replace(/^\/+/u, ``);

    return path.isAbsolute(trimmed) || trimmed.split(`/`).filter(Boolean).includes(`..`)
      ? ({ error: `path_traversal` } as const)
      : undefined;
  };

  const resolveUnderRoot = (relativePosix: string) => {
    const trimmed = relativePosix.trim().replaceAll(`\\`, `/`);
    const segments = trimmed.split(`/`).filter(Boolean);
    if (segments.includes(`..`)) {
      return { error: `path_traversal` } as const;
    }
    const absolute = path.resolve(projectRoot, ...segments);
    const relativeToRoot = path.relative(rootResolved, absolute);
    if (relativeToRoot.startsWith(`..`) || path.isAbsolute(relativeToRoot)) {
      return { error: `path_traversal` } as const;
    }

    return absolute;
  };

  const previewLine = (lineText: string) =>
    lineText.length > limits.grepPreviewChars ? `${lineText.slice(0, limits.grepPreviewChars)}…` : lineText;

  const findMatchIndexes = ({
    caseInsensitive,
    lines,
    pattern,
  }: {
    caseInsensitive: boolean;
    lines: string[];
    pattern: string;
  }) => {
    const flags = caseInsensitive ? `iu` : `u`;
    const regex = new RegExp(pattern, flags);
    const indexes: number[] = [];
    for (const [lineIndex, lineText] of lines.entries()) {
      if (regex.test(lineText)) {
        indexes.push(lineIndex);
      }
    }

    return indexes;
  };

  const collectContextLines = ({
    context,
    lines,
    matchIndexes,
    relativePathPosix,
  }: {
    context: number;
    lines: string[];
    matchIndexes: number[];
    relativePathPosix: string;
  }) => {
    const matchSet = new Set(matchIndexes);
    const included = new Set<number>();
    for (const matchIndex of matchIndexes) {
      const from = Math.max(0, matchIndex - context);
      const to = Math.min(lines.length - 1, matchIndex + context);
      for (let index = from; index <= to; index += 1) {
        included.add(index);
      }
    }

    return [...included]
      .toSorted((left, right) => left - right)
      .map(index => ({
        kind: matchSet.has(index) ? (`match` as const) : (`context` as const),
        line: index + 1,
        path: relativePathPosix,
        text: previewLine(lines[index] ?? ``),
      }));
  };

  const toGlobRegex = (pattern: string) => {
    let regex = ``;
    let index = 0;
    while (index < pattern.length) {
      const char = pattern[index];
      const next = pattern[index + 1];
      if (char === undefined) {
        break;
      }
      if (char === `*` && next === `*`) {
        regex += `.*`;
        index += 2;
        continue;
      }
      if (char === `*`) {
        regex += `[^/]*`;
        index += 1;
        continue;
      }
      if (char === `?`) {
        regex += `[^/]`;
        index += 1;
        continue;
      }
      regex += [`$`, `(`, `)`, `+`, `.`, `[`, `\\`, `]`, `^`, `{`, `|`, `}`].includes(char) ? `\\${char}` : char;
      index += 1;
    }

    return new RegExp(`^${regex}$`, `u`);
  };

  const toGitPath = (absolutePath: string) => path.relative(rootResolved, absolutePath).split(path.sep).join(`/`);

  const runGit =
    git ??
    (async (args: string[]) => {
      try {
        return Process.exitCode(
          await Process.spawn(rootResolved, [`git`, ...args], { capture: true, env: { GIT_TERMINAL_PROMPT: `0` } }),
        );
      } catch {
        return 1;
      }
    });

  const isTrackedByGit = async (absolutePath: string) =>
    (await runGit([`ls-files`, `--error-unmatch`, `--`, toGitPath(absolutePath)])) === 0;

  const movePath = async ({
    from,
    onRenameError,
    to,
  }: {
    from: string;
    onRenameError: `move_failed` | `rename_failed`;
    to: string;
  }) => {
    if (await isTrackedByGit(from)) {
      return (await runGit([`mv`, `-f`, `--`, toGitPath(from), toGitPath(to)])) === 0
        ? undefined
        : ({ error: `git_move_failed` } as const);
    }
    const renameError = await File.async.rename(from, to).catch(() => onRenameError);

    return renameError === undefined ? undefined : ({ error: renameError } as const);
  };

  const ensureDirectory = async ({
    error,
    target,
  }: {
    error: `move_mkdir_failed` | `write_mkdir_failed`;
    target: string;
  }) =>
    Directory.async
      .ensure(target)
      .then(() => undefined)
      .catch(() => error);

  const assertValidName = (name: string) => {
    const trimmed = name.trim();
    if (trimmed === `` || trimmed === `.` || trimmed === `..` || trimmed.includes(`/`) || trimmed.includes(`\\`)) {
      return { error: `invalid_name` } as const;
    }

    return undefined;
  };

  type FilesByGlob =
    { error: `glob_list_failed` | `glob_pattern_empty` | `path_traversal` } | { files: string[]; normalized: string };

  const filesByGlob = async (pattern: string): Promise<FilesByGlob> => {
    const normalized = pattern
      .trim()
      .replaceAll(`\\`, `/`)
      .replace(/^\.\/+/u, ``);
    if (normalized.length === 0) {
      return { error: `glob_pattern_empty` } as const;
    }
    const pathError = globChars.test(normalized)
      ? assertSafeRelativeScanPath(normalized)
      : resolveUnderRoot(normalized);
    if (pathError !== undefined && !_.isString(pathError)) {
      return pathError;
    }
    const files = await ignore.list({ cwd: projectRoot, globs: [normalized] }).catch(() => undefined);
    if (files === undefined) {
      return { error: `glob_list_failed` } as const;
    }

    return { files, normalized };
  };

  const readSearchableFile = async (relativePathPosix: string): Promise<SearchableFile | undefined> => {
    const absolute = path.join(projectRoot, relativePathPosix.split(`/`).join(path.sep));
    const raw = await File.async.bytes(absolute).catch(() => undefined);
    if (raw === undefined || raw.includes(0) || raw.byteLength > limits.maxFileBytes) {
      return undefined;
    }

    return { absolute, relativePathPosix, text: raw.toString(`utf8`) };
  };

  const eachSearchableFile = async ({
    files,
    visit,
  }: {
    files: string[];
    visit: (args: SearchableFile) => boolean | Promise<boolean>;
  }) => {
    for (const relativePathPosix of files) {
      const file = await readSearchableFile(relativePathPosix);
      if (file === undefined) {
        continue;
      }
      const shouldStop = await visit(file);
      if (shouldStop) {
        break;
      }
    }
  };

  const eachSearchableFileBatch = async ({
    files,
    visit,
  }: {
    files: string[];
    visit: (args: SearchableFile) => boolean | Promise<boolean>;
  }) => {
    for (let offset = 0; offset < files.length; offset += limits.grepScanBatchSize) {
      const batch = files.slice(offset, offset + limits.grepScanBatchSize);
      const loaded = await Promise.all(batch.map(readSearchableFile));
      for (const file of loaded) {
        if (file === undefined) {
          continue;
        }
        const shouldStop = await visit(file);
        if (shouldStop) {
          return;
        }
      }
    }
  };

  const clampHits = (maxHits: number | undefined) =>
    Math.min(Math.max(Math.trunc(maxHits ?? limits.grepMaxHitsDefault), 1), limits.grepMaxHitsLimit);

  const clampContext = (context: number | undefined) =>
    Math.min(Math.max(Math.trunc(context ?? 0), 0), limits.grepContextLimit);

  const grep = async ({
    caseInsensitive,
    context,
    glob: globPattern,
    maxHits,
    outputMode,
    pattern,
  }: {
    caseInsensitive?: boolean;
    context?: number;
    glob?: string;
    maxHits?: number;
    outputMode?: GrepOutputMode;
    pattern: string;
  }) => {
    const hitLimit = clampHits(maxHits);
    const contextLines = clampContext(context);
    const searchCaseInsensitive = caseInsensitive === true;
    const mode = outputMode ?? `content`;

    const validPattern = (() => {
      try {
        return new RegExp(pattern, searchCaseInsensitive ? `iu` : `u`);
      } catch {
        return undefined;
      }
    })();
    if (validPattern === undefined) {
      return { error: `grep_invalid_pattern` } as const;
    }

    const scopeGlob = (globPattern ?? `**/*`).trim().replaceAll(`\\`, `/`);
    if (scopeGlob.length === 0) {
      return { error: `grep_invalid_glob` } as const;
    }
    const scopePathError = globChars.test(scopeGlob)
      ? assertSafeRelativeScanPath(scopeGlob)
      : resolveUnderRoot(scopeGlob);
    if (scopePathError !== undefined && !_.isString(scopePathError)) {
      return scopePathError;
    }
    const scopeResult = await filesByGlob(scopeGlob);
    if (`error` in scopeResult) {
      return scopeResult.error === `path_traversal`
        ? scopeResult
        : scopeResult.error === `glob_pattern_empty`
          ? ({ error: `grep_invalid_glob` } as const)
          : ({ error: `grep_list_failed` } as const);
    }

    const files = scopeResult.files.toSorted((left, right) => left.localeCompare(right));
    const matchedFiles: string[] = [];
    const counts: { count: number; path: string }[] = [];
    const lines: GrepMatchLine[] = [];
    let matchCount = 0;
    let truncated = false;

    await eachSearchableFileBatch({
      files,
      visit: ({ relativePathPosix, text }) => {
        const fileLines = text.split(/\r?\n/u);
        const matchIndexes = findMatchIndexes({ caseInsensitive: searchCaseInsensitive, lines: fileLines, pattern });
        if (matchIndexes.length === 0) {
          return false;
        }

        if (mode === `files`) {
          matchedFiles.push(relativePathPosix);
          if (matchedFiles.length >= hitLimit) {
            truncated = files.at(-1) !== relativePathPosix;

            return true;
          }

          return false;
        }

        if (mode === `count`) {
          counts.push({ count: matchIndexes.length, path: relativePathPosix });
          if (counts.length >= hitLimit) {
            truncated = files.at(-1) !== relativePathPosix;

            return true;
          }

          return false;
        }

        const remaining = hitLimit - matchCount;
        const takenIndexes = matchIndexes.slice(0, remaining);
        matchCount += takenIndexes.length;
        lines.push(
          ...collectContextLines({
            context: contextLines,
            lines: fileLines,
            matchIndexes: takenIndexes,
            relativePathPosix,
          }),
        );
        if (matchCount >= hitLimit) {
          truncated = takenIndexes.length < matchIndexes.length || files.at(-1) !== relativePathPosix;

          return true;
        }

        return false;
      },
    });

    return { result: { counts, files: matchedFiles, lines, matchCount, outputMode: mode, scopeGlob, truncated } };
  };

  const glob = async ({ pattern }: { pattern: string }) => {
    const scopeResult = await filesByGlob(pattern);
    if (`error` in scopeResult) {
      return scopeResult;
    }
    const { files, normalized } = scopeResult;
    const segments = normalized.split(`/`).filter(Boolean);
    const wildcardIndex = segments.findIndex(segment => globChars.test(segment));
    const literalRoot = segments.slice(0, wildcardIndex === -1 ? segments.length : wildcardIndex).join(`/`);
    const searchRootAbsolute = resolveUnderRoot(literalRoot === `` ? `.` : literalRoot);
    if (!_.isString(searchRootAbsolute)) {
      return searchRootAbsolute;
    }

    const directorySet = new Set<string>();
    const matcher = toGlobRegex(normalized);
    const pending = [searchRootAbsolute];
    while (pending.length > 0) {
      const current = pending.pop();
      if (current === undefined) {
        continue;
      }
      const entries = await Directory.async.entries(current).catch(() => undefined);
      if (entries === undefined) {
        continue;
      }
      for (const entry of entries) {
        if (!entry.isDirectory() || noisyDirectoryNames.has(entry.name)) {
          continue;
        }
        const absolute = path.join(current, entry.name);
        const relative = path.relative(rootResolved, absolute).split(path.sep).join(`/`);
        if (relative !== `` && matcher.test(relative)) {
          directorySet.add(relative);
        }
        pending.push(absolute);
      }
    }

    const fileLines = files.toSorted((left, right) => left.localeCompare(right)).map(value => `file ${value}`);

    const directoryLines = [...directorySet]
      .toSorted((left, right) => left.localeCompare(right))
      .map(value => `dir ${value}`);

    const allLines = [...directoryLines, ...fileLines];
    const truncated = allLines.length > limits.globMaxResults;
    const visible = truncated ? allLines.slice(0, limits.globMaxResults) : allLines;

    const result = truncated
      ? `${visible.join(`\n`)}\n...[truncated: showing ${String(limits.globMaxResults)} of ${String(allLines.length)} paths]`
      : visible.join(`\n`);

    return { result } as const;
  };

  const listDirectory = async ({ path: relativePath }: { path?: string }) => {
    const absolute = resolveUnderRoot(relativePath ?? `.`);
    if (!_.isString(absolute)) {
      return absolute;
    }
    const names = await Directory.async.entries(absolute).catch(() => undefined);
    if (names === undefined) {
      return { error: `list_failed` } as const;
    }

    const visible = names
      .filter(entry => !noisyDirectoryNames.has(entry.name))
      .toSorted((left, right) => left.name.localeCompare(right.name));

    const truncated = visible.length > limits.listMaxEntries;
    const sliced = truncated ? visible.slice(0, limits.listMaxEntries) : visible;
    const lines = sliced.map(entry => `${entry.isDirectory() ? `dir` : `file`} ${entry.name}`);

    const result = truncated
      ? `${lines.join(`\n`)}\n...[truncated: showing ${String(limits.listMaxEntries)} of ${String(visible.length)} entries]`
      : lines.join(`\n`);

    return { result } as const;
  };

  const readFile = async ({
    limit,
    maxChars,
    offset,
    path: relativePath,
  }: {
    limit?: number;
    maxChars?: number;
    offset?: number;
    path: string;
  }) => {
    const absolute = resolveUnderRoot(relativePath);
    if (!_.isString(absolute)) {
      return absolute;
    }
    const raw = await File.async.bytes(absolute).catch(() => undefined);
    if (raw === undefined) {
      return { error: `read_failed` } as const;
    }
    if (raw.includes(0)) {
      return { error: `read_binary` } as const;
    }

    const text = raw.toString(`utf8`);
    const fileLines = text.length === 0 ? [] : text.split(/\r?\n/u);
    const startLine = Math.max(Math.trunc(offset ?? 1), 1);
    if (fileLines.length === 0) {
      return { result: `` } as const;
    }
    if (startLine > fileLines.length) {
      return { result: `Offset is past the end of the file (${String(fileLines.length)} lines).` } as const;
    }

    const lineLimit = Math.min(Math.max(Math.trunc(limit ?? limits.defaultReadLines), 1), limits.maxReadLines);
    const window = fileLines.slice(startLine - 1, startLine - 1 + lineLimit);
    const endLine = startLine + window.length - 1;
    const width = String(endLine).length;
    const numbered = window.map((lineText, index) => `${String(startLine + index).padStart(width, ` `)}|${lineText}`);
    const joined = numbered.join(`\n`);
    const readLimit = Math.min(Math.max(maxChars ?? limits.defaultReadChars, limits.minReadChars), limits.maxReadChars);
    const nextLine = endLine + 1;
    const hasMoreLines = nextLine <= fileLines.length;
    if (joined.length > readLimit) {
      return {
        result: `${joined.slice(0, readLimit)}\n\n...[truncated: continue from line ${String(startLine)}]`,
      } as const;
    }
    if (hasMoreLines) {
      return { result: `${joined}\n\n...[truncated: continue from line ${String(nextLine)}]` } as const;
    }

    return { result: joined } as const;
  };

  const grepReplace = async ({
    glob: globPattern,
    newString,
    oldString,
  }: {
    glob: string;
    newString: string;
    oldString: string;
  }) => {
    if (oldString.length === 0) {
      return { error: `old_string_empty` } as const;
    }
    const scopeGlob = globPattern.trim().replaceAll(`\\`, `/`);
    const scopeResult = await filesByGlob(scopeGlob);
    if (`error` in scopeResult) {
      return scopeResult.error === `path_traversal` ? scopeResult : ({ error: `search_scope_failed` } as const);
    }
    const changedFiles: string[] = [];
    const state = { hasWriteError: false };

    await eachSearchableFile({
      files: scopeResult.files,
      visit: async ({ absolute, relativePathPosix, text }) => {
        if (!text.includes(oldString)) {
          return false;
        }

        const next = text.split(oldString).join(newString);

        const failed = await File.async
          .write(absolute, next)
          .then(() => false)
          .catch(() => true);
        if (failed) {
          state.hasWriteError = true;

          return true;
        }

        changedFiles.push(relativePathPosix);

        return false;
      },
    });

    if (state.hasWriteError) {
      return { error: `search_write_failed` } as const;
    }

    if (changedFiles.length === 0) {
      return { error: `old_string_not_found` } as const;
    }

    return { result: { files: changedFiles.toSorted((left, right) => left.localeCompare(right)), scopeGlob } } as const;
  };

  const writeFile = async ({ content, path: relativePath }: { content: string; path: string }) => {
    if (content.length > limits.maxWriteChars) {
      return { error: `write_too_large` } as const;
    }
    const absolute = resolveUnderRoot(relativePath);
    if (!_.isString(absolute)) {
      return absolute;
    }
    const mkdirError = await ensureDirectory({ error: `write_mkdir_failed`, target: path.dirname(absolute) });
    if (mkdirError !== undefined) {
      return { error: mkdirError } as const;
    }
    const writeError = await File.async.write(absolute, content).catch(() => `write_failed` as const);
    if (writeError !== undefined) {
      return { error: writeError } as const;
    }

    return {};
  };

  const renameFile = async ({ newName, path: relativePath }: { newName: string; path: string }) => {
    const done = { error: undefined } as const;
    const nameError = assertValidName(newName);
    if (nameError !== undefined) {
      return nameError;
    }
    const sourceAbsolute = resolveUnderRoot(relativePath);
    if (!_.isString(sourceAbsolute)) {
      return sourceAbsolute;
    }
    const targetAbsolute = path.join(path.dirname(sourceAbsolute), newName.trim());
    const moveError = await movePath({ from: sourceAbsolute, onRenameError: `rename_failed`, to: targetAbsolute });
    if (moveError !== undefined) {
      return moveError;
    }

    return done;
  };

  const moveFile = async ({ directoryPath, path: relativePath }: { directoryPath: string; path: string }) => {
    const sourceAbsolute = resolveUnderRoot(relativePath);
    if (!_.isString(sourceAbsolute)) {
      return sourceAbsolute;
    }
    const targetDirectoryAbsolute = resolveUnderRoot(directoryPath);
    if (!_.isString(targetDirectoryAbsolute)) {
      return targetDirectoryAbsolute;
    }
    const mkdirError = await ensureDirectory({ error: `move_mkdir_failed`, target: targetDirectoryAbsolute });
    if (mkdirError !== undefined) {
      return { error: mkdirError } as const;
    }
    const targetAbsolute = path.join(targetDirectoryAbsolute, path.basename(sourceAbsolute));
    const moveError = await movePath({ from: sourceAbsolute, onRenameError: `move_failed`, to: targetAbsolute });
    if (moveError !== undefined) {
      return moveError;
    }

    return {};
  };

  const deleteFile = async ({ path: relativePath }: { path: string }) => {
    const absolute = resolveUnderRoot(relativePath);
    if (!_.isString(absolute)) {
      return absolute;
    }
    const removeError = await Directory.async.remove(absolute, { force: false }).catch(() => `delete_failed` as const);
    if (removeError !== undefined) {
      return { error: removeError } as const;
    }

    return {};
  };

  return { deleteFile, glob, grep, grepReplace, limits, listDirectory, moveFile, readFile, renameFile, writeFile };
};

export type Workspace = ReturnType<typeof Workspace>;
