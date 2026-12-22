/* cspell:word unmatch */
/* eslint-disable unicorn/prefer-string-repeat */
import { Directory, File } from "@snappy/node";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

import { Workspace } from "./Workspace";

const withWorkspace = async (
  {
    files,
    git,
    listFiles,
    prepare,
  }: {
    files?: string[];
    git?: (args: string[]) => Promise<number>;
    listFiles?: (args: { cwd: string; globs?: string[] }) => Promise<string[]>;
    prepare?: (root: string) => Promise<void>;
  },
  run: (args: {
    list: ReturnType<typeof vi.fn<(args: { cwd: string; globs?: string[] }) => Promise<string[]>>>;
    root: string;
    workspace: ReturnType<typeof Workspace>;
  }) => Promise<void>,
) =>
  Directory.withTemp(async root => {
    const list = vi.fn(async (args: { cwd: string; globs?: string[] }) => {
      if (listFiles !== undefined) {
        return listFiles(args);
      }
      await Promise.resolve();

      return files ?? [];
    });
    if (prepare !== undefined) {
      await prepare(root);
    }
    const workspace = Workspace({ git, ignore: { list }, projectRoot: root });
    await run({ list, root, workspace });
  }, `snappy-workspace-test-`);

const trackedGit = () =>
  vi.fn(async (args: string[]) => {
    await Promise.resolve();

    return args[0] === `ls-files` || args[0] === `mv` ? 0 : 1;
  });

const untrackedGit = () =>
  vi.fn(async () => {
    await Promise.resolve();

    return 1;
  });

describe(`listDirectory`, () => {
  it(`returns sorted files and directories`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `a-folder`));
          await File.async.write(path.join(root, `b.txt`), `b`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.listDirectory({ path: `.` })).resolves.toStrictEqual({
          result: `dir a-folder\nfile b.txt`,
        });
      },
    );
  });

  it(`hides noisy directories`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `.git`));
          await Directory.async.ensure(path.join(root, `node_modules`));
          await File.async.write(path.join(root, `keep.txt`), `k`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.listDirectory({ path: `.` })).resolves.toStrictEqual({ result: `file keep.txt` });
      },
    );
  });

  it(`returns path_traversal for unsafe path`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.listDirectory({ path: `../outside` })).resolves.toStrictEqual({ error: `path_traversal` });
    });
  });

  it(`returns list_failed when directory is missing`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.listDirectory({ path: `missing` })).resolves.toStrictEqual({ error: `list_failed` });
    });
  });
});

describe(`readFile`, () => {
  it(`returns path_traversal for unsafe path`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.readFile({ path: `../outside.txt` })).resolves.toStrictEqual({ error: `path_traversal` });
    });
  });

  it(`returns read_binary for binary files`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await File.async.write(path.join(root, `bin.dat`), Buffer.from([1, 0, 2]));
        },
      },
      async ({ workspace }) => {
        await expect(workspace.readFile({ path: `bin.dat` })).resolves.toStrictEqual({ error: `read_binary` });
      },
    );
  });

  it(`returns numbered lines for the requested window`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await File.async.write(path.join(root, `note.txt`), `one\ntwo\nthree\nfour`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.readFile({ limit: 2, offset: 2, path: `note.txt` })).resolves.toStrictEqual({
          result: `2|two\n3|three\n\n...[truncated: continue from line 4]`,
        });
      },
    );
  });

  it(`truncates content when numbered window exceeds effective read limit`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          const content = `x`.repeat(600);
          await File.async.write(path.join(root, `note.txt`), content);
        },
      },
      async ({ workspace }) => {
        const result = await workspace.readFile({ maxChars: 100, path: `note.txt` });
        if (`error` in result) {
          throw new Error(`unexpected error`);
        }

        expect(result.result.endsWith(`\n\n...[truncated: continue from line 1]`)).toBe(true);
        expect(result.result.startsWith(`1|${`x`.repeat(498)}`)).toBe(true);
      },
    );
  });

  it(`returns read_failed when file is missing`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.readFile({ path: `missing.txt` })).resolves.toStrictEqual({ error: `read_failed` });
    });
  });
});

describe(`writeFile`, () => {
  it(`writes content and creates nested directory`, async () => {
    await withWorkspace({}, async ({ root, workspace }) => {
      await expect(workspace.writeFile({ content: `hello`, path: `nested/file.txt` })).resolves.toStrictEqual({});
      await expect(File.async.read(path.join(root, `nested/file.txt`))).resolves.toBe(`hello`);
    });
  });

  it(`returns write_too_large when content exceeds limit`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      const tooLarge = `a`.repeat(workspace.limits.maxWriteChars + 1);

      await expect(workspace.writeFile({ content: tooLarge, path: `big.txt` })).resolves.toStrictEqual({
        error: `write_too_large`,
      });
    });
  });

  it(`returns path_traversal for unsafe path`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.writeFile({ content: `x`, path: `../outside.txt` })).resolves.toStrictEqual({
        error: `path_traversal`,
      });
    });
  });
});

describe(`grepReplace`, () => {
  it(`returns old_string_empty when oldString is empty`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await File.async.write(path.join(root, `story.txt`), `abc`);
        },
      },
      async ({ workspace }) => {
        await expect(
          workspace.grepReplace({ glob: `story.txt`, newString: `b`, oldString: `` }),
        ).resolves.toStrictEqual({ error: `old_string_empty` });
      },
    );
  });

  it(`replaces all matches in all files under glob`, async () => {
    await withWorkspace(
      {
        files: [`src/a.txt`, `src/b.txt`],
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `src`));
          await File.async.write(path.join(root, `src/a.txt`), `a a a`);
          await File.async.write(path.join(root, `src/b.txt`), `x a`);
        },
      },
      async ({ root, workspace }) => {
        await expect(workspace.grepReplace({ glob: `src/**`, newString: `b`, oldString: `a` })).resolves.toStrictEqual({
          result: { files: [`src/a.txt`, `src/b.txt`], scopeGlob: `src/**` },
        });
        await expect(File.async.read(path.join(root, `src/a.txt`))).resolves.toBe(`b b b`);
        await expect(File.async.read(path.join(root, `src/b.txt`))).resolves.toBe(`x b`);
      },
    );
  });

  it(`returns path_traversal for unsafe glob`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(
        workspace.grepReplace({ glob: `../outside/**`, newString: `b`, oldString: `a` }),
      ).resolves.toStrictEqual({ error: `path_traversal` });
    });
  });

  it(`returns search_scope_failed when glob listing fails`, async () => {
    await withWorkspace({}, async ({ root }) => {
      const workspace = Workspace({
        ignore: {
          list: async () => {
            await Promise.resolve();
            throw new Error(`boom`);
          },
        },
        projectRoot: root,
      });

      await expect(workspace.grepReplace({ glob: `src/**`, newString: `b`, oldString: `a` })).resolves.toStrictEqual({
        error: `search_scope_failed`,
      });
    });
  });

  it(`returns old_string_not_found when text is absent`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.grepReplace({ glob: `**/*`, newString: `b`, oldString: `a` })).resolves.toStrictEqual({
        error: `old_string_not_found`,
      });
    });
  });

  it(`skips binary files and updates text files`, async () => {
    await withWorkspace(
      {
        files: [`bin.dat`, `ok.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `bin.dat`), Buffer.from([1, 0, 2]));
          await File.async.write(path.join(root, `ok.txt`), `a`);
        },
      },
      async ({ root, workspace }) => {
        await expect(workspace.grepReplace({ glob: `**/*`, newString: `b`, oldString: `a` })).resolves.toStrictEqual({
          result: { files: [`ok.txt`], scopeGlob: `**/*` },
        });
        await expect(File.async.read(path.join(root, `ok.txt`))).resolves.toBe(`b`);
      },
    );
  });

  it(`returns old_string_not_found when files are outside scope`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `src`));
          await File.async.write(path.join(root, `story.txt`), `a`);
          await File.async.write(path.join(root, `src/in-scope.txt`), `x`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grepReplace({ glob: `src/**`, newString: `b`, oldString: `a` })).resolves.toStrictEqual({
          error: `old_string_not_found`,
        });
      },
    );
  });

  it(`works with concrete file path as glob`, async () => {
    await withWorkspace(
      {
        files: [`src/story.txt`],
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `src`));
          await File.async.write(path.join(root, `src/story.txt`), `a`);
        },
      },
      async ({ root, workspace }) => {
        await expect(
          workspace.grepReplace({ glob: `src/story.txt`, newString: `b`, oldString: `a` }),
        ).resolves.toStrictEqual({ result: { files: [`src/story.txt`], scopeGlob: `src/story.txt` } });
        await expect(File.async.read(path.join(root, `src/story.txt`))).resolves.toBe(`b`);
      },
    );
  });
});

describe(`grep`, () => {
  it(`matches case-insensitive patterns when caseInsensitive is true`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `FoO`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ caseInsensitive: true, pattern: `foo` })).resolves.toStrictEqual({
          result: {
            counts: [],
            files: [],
            lines: [{ kind: `match`, line: 1, path: `a.txt`, text: `FoO` }],
            matchCount: 1,
            outputMode: `content`,
            scopeGlob: `**/*`,
            truncated: false,
          },
        });
      },
    );
  });

  it(`supports anchors in regex patterns`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `start\nmiddle\nend`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ pattern: `^start$` })).resolves.toMatchObject({
          result: { lines: [{ kind: `match`, line: 1, path: `a.txt`, text: `start` }], matchCount: 1 },
        });
      },
    );
  });

  it(`supports character classes and quantifiers`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `id-12\nid-abc\nid-9`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ pattern: `^id-[0-9]{1,2}$` })).resolves.toMatchObject({
          result: {
            lines: [
              { kind: `match`, line: 1, path: `a.txt`, text: `id-12` },
              { kind: `match`, line: 3, path: `a.txt`, text: `id-9` },
            ],
            matchCount: 2,
          },
        });
      },
    );
  });

  it(`supports escaped literals in regex`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `a.b\nabc\na-b`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ pattern: String.raw`^a\.b$` })).resolves.toMatchObject({
          result: { lines: [{ kind: `match`, line: 1, path: `a.txt`, text: `a.b` }], matchCount: 1 },
        });
      },
    );
  });

  it(`applies regex case-insensitive flag correctly`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `FOO\nfoo\nFoO`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ caseInsensitive: true, pattern: `^foo$` })).resolves.toMatchObject({
          result: { matchCount: 3 },
        });
      },
    );
  });

  it(`returns matching lines and respects maxHits`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`, `b.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `foo\nbar\nfoo`);
          await File.async.write(path.join(root, `b.txt`), `foo`);
        },
      },
      async ({ list, workspace }) => {
        await expect(workspace.grep({ maxHits: 2, pattern: `fo+` })).resolves.toStrictEqual({
          result: {
            counts: [],
            files: [],
            lines: [
              { kind: `match`, line: 1, path: `a.txt`, text: `foo` },
              { kind: `match`, line: 3, path: `a.txt`, text: `foo` },
            ],
            matchCount: 2,
            outputMode: `content`,
            scopeGlob: `**/*`,
            truncated: true,
          },
        });

        const args = list.mock.calls[0]?.[0];

        expect(args?.globs).toStrictEqual([`**/*`]);
        expect(args?.cwd).toBeTypeOf(`string`);
      },
    );
  });

  it(`returns matching files in files output mode`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`, `b.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `foo`);
          await File.async.write(path.join(root, `b.txt`), `bar`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ outputMode: `files`, pattern: `foo` })).resolves.toMatchObject({
          result: { files: [`a.txt`], outputMode: `files` },
        });
      },
    );
  });

  it(`returns per-file counts in count output mode`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `foo\nbar\nfoo`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ outputMode: `count`, pattern: `foo` })).resolves.toMatchObject({
          result: { counts: [{ count: 2, path: `a.txt` }], outputMode: `count` },
        });
      },
    );
  });

  it(`includes surrounding context lines`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `one\ntwo\nthree`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ context: 1, pattern: `two` })).resolves.toMatchObject({
          result: {
            lines: [
              { kind: `context`, line: 1, path: `a.txt`, text: `one` },
              { kind: `match`, line: 2, path: `a.txt`, text: `two` },
              { kind: `context`, line: 3, path: `a.txt`, text: `three` },
            ],
          },
        });
      },
    );
  });

  it(`normalizes maxHits below one to one match`, async () => {
    await withWorkspace(
      {
        files: [`a.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `foo\nfoo`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ maxHits: 0, pattern: `foo` })).resolves.toMatchObject({
          result: { matchCount: 1, truncated: true },
        });
      },
    );
  });

  it(`returns grep_invalid_pattern for invalid regex`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.grep({ pattern: `(` })).resolves.toStrictEqual({ error: `grep_invalid_pattern` });
    });
  });

  it(`returns path_traversal for unsafe glob`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.grep({ glob: `../x`, pattern: `x` })).resolves.toStrictEqual({ error: `path_traversal` });
    });
  });

  it(`returns grep_list_failed when ignore list fails`, async () => {
    await withWorkspace({}, async ({ root }) => {
      const workspace = Workspace({
        ignore: {
          list: async () => {
            await Promise.resolve();
            throw new Error(`boom`);
          },
        },
        projectRoot: root,
      });

      await expect(workspace.grep({ pattern: `x` })).resolves.toStrictEqual({ error: `grep_list_failed` });
    });
  });

  it(`scans only files under glob`, async () => {
    await withWorkspace(
      {
        files: [`src/a.txt`],
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `src`));
          await File.async.write(path.join(root, `src/a.txt`), `needle`);
        },
      },
      async ({ list, workspace }) => {
        await expect(workspace.grep({ glob: `src/**`, pattern: `needle` })).resolves.toMatchObject({
          result: { lines: [{ kind: `match`, line: 1, path: `src/a.txt`, text: `needle` }], scopeGlob: `src/**` },
        });
        expect(list.mock.calls[0]?.[0]?.globs).toStrictEqual([`src/**`]);
      },
    );
  });

  it(`skips unreadable files and still counts readable matches`, async () => {
    await withWorkspace(
      {
        files: [`ok.txt`, `missing.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `ok.txt`), `needle`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ pattern: `needle` })).resolves.toMatchObject({
          result: { lines: [{ kind: `match`, line: 1, path: `ok.txt`, text: `needle` }] },
        });
      },
    );
  });

  it(`skips binary and oversized files`, async () => {
    await withWorkspace(
      {
        files: [`bin.dat`, `big.txt`, `ok.txt`],
        prepare: async root => {
          await File.async.write(path.join(root, `bin.dat`), Buffer.from([1, 0, 2]));
          await File.async.write(path.join(root, `big.txt`), `x`.repeat(900_001));
          await File.async.write(path.join(root, `ok.txt`), `needle`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.grep({ pattern: `needle` })).resolves.toMatchObject({
          result: { lines: [{ kind: `match`, line: 1, path: `ok.txt`, text: `needle` }] },
        });
      },
    );
  });
});

describe(`glob`, () => {
  it(`returns matched directories and files sorted`, async () => {
    await withWorkspace(
      {
        listFiles: async ({ globs }) => {
          await Promise.resolve();

          return globs?.[0] === `src/*` ? [`src/a.ts`] : [];
        },
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `src/dir`));
          await File.async.write(path.join(root, `src/a.ts`), `a`);
          await File.async.write(path.join(root, `src/dir/b.ts`), `b`);
        },
      },
      async ({ workspace }) => {
        await expect(workspace.glob({ pattern: `src/*` })).resolves.toStrictEqual({
          result: `dir src/dir\nfile src/a.ts`,
        });
      },
    );
  });

  it(`does not walk noisy directories`, async () => {
    await withWorkspace(
      {
        listFiles: async () => {
          await Promise.resolve();

          return [];
        },
        prepare: async root => {
          await Directory.async.ensure(path.join(root, `.git/objects`));
          await Directory.async.ensure(path.join(root, `src`));
        },
      },
      async ({ workspace }) => {
        await expect(workspace.glob({ pattern: `**` })).resolves.toStrictEqual({ result: `dir src` });
      },
    );
  });

  it(`returns path_traversal for unsafe pattern`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.glob({ pattern: `../outside/*` })).resolves.toStrictEqual({ error: `path_traversal` });
    });
  });

  it(`returns glob_pattern_empty for empty pattern`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.glob({ pattern: `   ` })).resolves.toStrictEqual({ error: `glob_pattern_empty` });
    });
  });

  it(`returns glob_list_failed when ignore list fails`, async () => {
    await withWorkspace({}, async ({ root }) => {
      const workspace = Workspace({
        ignore: {
          list: async () => {
            await Promise.resolve();
            throw new Error(`boom`);
          },
        },
        projectRoot: root,
      });

      await expect(workspace.glob({ pattern: `src/*` })).resolves.toStrictEqual({ error: `glob_list_failed` });
    });
  });
});

describe(`renameFile`, () => {
  it(`returns path_traversal for unsafe source path`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.renameFile({ newName: `new.txt`, path: `../old.txt` })).resolves.toStrictEqual({
        error: `path_traversal`,
      });
    });
  });

  it(`returns invalid_name for unsafe target name`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.renameFile({ newName: `../bad.txt`, path: `a.txt` })).resolves.toStrictEqual({
        error: `invalid_name`,
      });
    });
  });

  it(`renames tracked file via git mv`, async () => {
    const git = trackedGit();
    await withWorkspace({ git }, async ({ workspace }) => {
      await expect(workspace.renameFile({ newName: `new.txt`, path: `old.txt` })).resolves.toStrictEqual({
        error: undefined,
      });
      expect(git.mock.calls).toStrictEqual([
        [[`ls-files`, `--error-unmatch`, `--`, `old.txt`]],
        [[`mv`, `-f`, `--`, `old.txt`, `new.txt`]],
      ]);
    });
  });

  it(`renames untracked file without git mv`, async () => {
    const git = untrackedGit();
    await withWorkspace(
      {
        git,
        prepare: async root => {
          await File.async.write(path.join(root, `old.txt`), `a`);
        },
      },
      async ({ root, workspace }) => {
        await expect(workspace.renameFile({ newName: `new.txt`, path: `old.txt` })).resolves.toStrictEqual({
          error: undefined,
        });
        await expect(File.async.read(path.join(root, `new.txt`))).resolves.toBe(`a`);
        expect(git.mock.calls).toStrictEqual([[[`ls-files`, `--error-unmatch`, `--`, `old.txt`]]]);
      },
    );
  });
});

describe(`moveFile`, () => {
  it(`returns path_traversal for unsafe source path`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.moveFile({ directoryPath: `dir`, path: `../a.txt` })).resolves.toStrictEqual({
        error: `path_traversal`,
      });
    });
  });

  it(`moves tracked file into target directory via git mv`, async () => {
    const git = trackedGit();
    await withWorkspace({ git }, async ({ workspace }) => {
      await expect(workspace.moveFile({ directoryPath: `dir`, path: `a.txt` })).resolves.toStrictEqual({});
      expect(git.mock.calls).toStrictEqual([
        [[`ls-files`, `--error-unmatch`, `--`, `a.txt`]],
        [[`mv`, `-f`, `--`, `a.txt`, `dir/a.txt`]],
      ]);
    });
  });

  it(`moves untracked file into target directory without git mv`, async () => {
    const git = untrackedGit();
    await withWorkspace(
      {
        git,
        prepare: async root => {
          await File.async.write(path.join(root, `a.txt`), `a`);
        },
      },
      async ({ root, workspace }) => {
        await expect(workspace.moveFile({ directoryPath: `dir`, path: `a.txt` })).resolves.toStrictEqual({});
        await expect(File.async.read(path.join(root, `dir/a.txt`))).resolves.toBe(`a`);
        expect(git.mock.calls).toStrictEqual([[[`ls-files`, `--error-unmatch`, `--`, `a.txt`]]]);
      },
    );
  });

  it(`returns path_traversal for unsafe target directory`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.moveFile({ directoryPath: `../out`, path: `a.txt` })).resolves.toStrictEqual({
        error: `path_traversal`,
      });
    });
  });
});

describe(`deleteFile`, () => {
  it(`returns path_traversal for unsafe path`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.deleteFile({ path: `../outside.txt` })).resolves.toStrictEqual({
        error: `path_traversal`,
      });
    });
  });

  it(`deletes existing file`, async () => {
    await withWorkspace(
      {
        prepare: async root => {
          await File.async.write(path.join(root, `gone.txt`), `x`);
        },
      },
      async ({ root, workspace }) => {
        await expect(workspace.deleteFile({ path: `gone.txt` })).resolves.toStrictEqual({});
        await expect(File.async.access(path.join(root, `gone.txt`))).rejects.toBeDefined();
      },
    );
  });

  it(`returns delete_failed when file is missing`, async () => {
    await withWorkspace({}, async ({ workspace }) => {
      await expect(workspace.deleteFile({ path: `missing.txt` })).resolves.toStrictEqual({ error: `delete_failed` });
    });
  });
});
