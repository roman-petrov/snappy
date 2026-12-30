/* @vitest-environment node */
import type { TaskPluginContext } from "@snappy/tasks";

import * as filesystem from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";

import {
  createAssistantTools,
  createDocumentPublisher,
  createProjectTools,
  formatChecks,
  Workspace,
  type WorkspaceCheckSummary,
} from "./Server";

const context: TaskPluginContext = {
  addArtifact: async () => {
    await Promise.resolve();

    return {
      createdAt: `2026-01-01T00:00:00.000Z`,
      id: `a-1`,
      kind: `file`,
      metadata: {},
      mime: ``,
      taskId: `task-1`,
      text: ``,
      title: ``,
      url: ``,
    };
  },
  addMessage: async () => {
    await Promise.resolve();

    return {
      attachments: [],
      content: ``,
      createdAt: `2026-01-01T00:00:00.000Z`,
      id: `m-1`,
      role: `assistant`,
      taskId: `task-1`,
    };
  },
  askHuman: async () => {
    await Promise.resolve();

    return ``;
  },
  chatModel: async () => {
    await Promise.resolve();
    throw new Error(`unused`);
  },
  delegate: async () => {
    await Promise.resolve();

    return undefined;
  },
  generateImage: async () => {
    await Promise.resolve();

    return {
      artifact: {
        createdAt: `2026-01-01T00:00:00.000Z`,
        id: `a-1`,
        kind: `image`,
        metadata: {},
        mime: `image/png`,
        taskId: `task-1`,
        text: ``,
        title: ``,
        url: ``,
      },
      url: ``,
    };
  },
  getTask: async () => {
    await Promise.resolve();

    return undefined;
  },
  locale: `ru`,
  recordCost: async () => {
    await Promise.resolve();
  },
  runAgent: async () => {
    await Promise.resolve();

    return { answer: ``, messages: [], stopped: false };
  },
  setStatus: async () => {
    await Promise.resolve();
  },
  setStep: async () => {
    await Promise.resolve();
  },
  setSteps: async () => {
    await Promise.resolve();
  },
  setView: async () => {
    await Promise.resolve();
  },
  taskId: `task-1`,
  userId: `user-1`,
  webSearch: async () => {
    await Promise.resolve();

    return ``;
  },
};

describe(`assistant tools`, () => {
  const heading = { summary: `An exercise`, title: `Practice` };
  const text = { kind: `text` as const, paragraphs: [`Draw a circle.`], title: `Draw` };
  const previousResult = { data: { ...heading, blocks: [text] }, kind: `document` };

  it(`limits delegation to the catalog supplied by the engine`, async () => {
    const delegate = vi.fn(context.delegate);
    const tools = createAssistantTools({ ...context, delegate, delegates: [{ description: `Review`, id: `review` }] });
    const input = { goal: `Review the draft`, pluginId: `unknown` };

    expect(createAssistantTools(context)[`delegate`]).toBeUndefined();
    expect(tools[`delegate`]?.inputSchema.safeParse(input).success).toBe(false);
    await tools[`delegate`]?.execute(input);
    expect(delegate).not.toHaveBeenCalled();
    await tools[`delegate`]?.execute({ ...input, pluginId: `review` });
    expect(delegate).toHaveBeenCalledExactlyOnceWith({ ...input, pluginId: `review` });
  });

  it(`expands a reference to a previous block before saving`, async () => {
    const publisher = createDocumentPublisher({ ...context, previousResult });
    const next = { ...text, title: `Repeat` };
    await publisher.tool.execute({ ...heading, blocks: [{ index: 0, kind: `reuse` }, next] });

    expect(publisher.view()?.data).toStrictEqual({ ...heading, blocks: [text, next] });
  });

  it(`rejects a missing reference without publishing a partial document`, async () => {
    const publisher = createDocumentPublisher({ ...context, previousResult });
    await publisher.tool.execute({ ...heading, blocks: [text, { childId: `unknown`, kind: `reuse` }] });
    expect(publisher.view()).toBeUndefined();
    await publisher.tool.execute({ ...heading, blocks: [text, { index: 1, kind: `reuse` }] });
    expect(publisher.view()).toBeUndefined();
  });

  it(`reports observable stages separately from the requested deliverable`, async () => {
    const setSteps = vi.fn(context.setSteps);
    const tools = createAssistantTools({ ...context, setSteps });
    const step = { status: `running`, title: `Compare sizes` };
    await tools[`update_plan`]?.execute({ steps: [step] });

    expect(setSteps).toHaveBeenCalledExactlyOnceWith([{ ...step, id: `stage-1` }]);
  });
});

describe(`formatChecks`, () => {
  it(`prints normalized names and status without command output`, () => {
    expect(
      formatChecks([
        { code: 0, kind: `test`, name: `Тесты`, status: `passed` },
        { code: 2, kind: `lint`, name: `Линт`, status: `failed` },
        { kind: `build`, name: `Сборка`, status: `timeout` },
      ]),
    ).toBe(`Тесты: код 0\nЛинт: ошибка, код 2\nСборка: таймаут`);
  });
});

describe(`Workspace`, () => {
  it(`rejects external and dangling directory links and can create files through an internal link`, async () => {
    const { mkdir, mkdtemp, readFile, realpath, rm, writeFile } = filesystem;
    const temporary = await mkdtemp(join(tmpdir(), `snappy-workspace-`));
    const root = join(temporary, `project`);
    const outside = join(temporary, `sibling`);
    const inside = join(root, `inside`);
    const existing = join(outside, `existing.txt`);

    const verify = async () => {
      await Promise.all([
        mkdir(inside, { recursive: true }),
        mkdir(outside),
        ...[`dangling`, `external`, `internal`].map(async name => mkdir(join(root, name), { recursive: true })),
      ]);
      await writeFile(existing, `unchanged`);
      const canonicalRoot = await realpath(root);

      // Model link resolution at the filesystem boundary without requiring permission to create links.
      const resolvePath = vi.spyOn(filesystem, `realpath`).mockImplementation(async (path, options) => {
        if (path === join(canonicalRoot, `external`)) {
          return realpath(outside, options);
        }
        if (path === join(canonicalRoot, `internal`)) {
          return realpath(inside, options);
        }
        if (path === join(canonicalRoot, `dangling`)) {
          return realpath(join(temporary, `missing`), options);
        }

        return realpath(path, options);
      });

      const assertWorkspace = async () => {
        await expect(Workspace.list(root, `external`)).rejects.toThrow(`path is outside project`);
        await expect(Workspace.read(root, `external/existing.txt`)).rejects.toThrow(`path is outside project`);
        await expect(Workspace.write(root, `external/new/file.txt`, `content`)).rejects.toThrow(
          `path is outside project`,
        );
        await expect(Workspace.write(root, `dangling/file.txt`, `content`)).rejects.toMatchObject({ code: `ENOENT` });
        await expect(readFile(existing, `utf8`)).resolves.toBe(`unchanged`);
        await expect(Workspace.write(root, `internal/new/file.txt`, `content`)).resolves.toContain(`file.txt`);
        await expect(Workspace.read(root, `inside/new/file.txt`)).resolves.toBe(`content`);
      };
      await assertWorkspace().finally(() => resolvePath.mockRestore());
    };
    await verify().finally(async () => rm(temporary, { force: true, recursive: true }));
  });
});

describe(`createProjectTools`, () => {
  it(`classifies checks and preserves success, failure, and timeout`, async () => {
    const seen: WorkspaceCheckSummary[] = [];

    const run = vi
      .spyOn(Workspace, `run`)
      .mockResolvedValueOnce(
        `exit=0
all good`,
      )
      .mockResolvedValueOnce(
        `exit=1
fail`,
      )
      .mockResolvedValueOnce(
        `exit=timeout
`,
      )
      .mockResolvedValue(`unavailable`);

    const tools = createProjectTools(
      context,
      `.`,
      () => undefined,
      summary => {
        seen.push(summary);
      },
    );

    const assertChecks = async () => {
      await tools[`run`]?.execute({ command: `bun test packages/secret --token=abc` });
      await tools[`run`]?.execute({ command: `npx tsc --noEmit` });
      await tools[`run`]?.execute({ command: `npm run lint` });
      await tools[`run`]?.execute({ command: `bun run build` });
      await tools[`run`]?.execute({ command: `echo bun test` });
      await tools[`run`]?.execute({ command: `ls -la` });
      expect(seen).toStrictEqual([
        { code: 0, kind: `test`, name: `Тесты`, status: `passed` },
        { code: 1, kind: `types`, name: `Типы`, status: `failed` },
        { kind: `lint`, name: `Линт`, status: `timeout` },
        { kind: `build`, name: `Сборка`, status: `unknown` },
      ]);
    };
    await assertChecks().finally(() => run.mockRestore());
  });

  it(`reports a recognized check from the mocked run and ignores shell plus secrets`, async () => {
    const seen: WorkspaceCheckSummary[] = [];
    const run = vi.spyOn(Workspace, `run`).mockResolvedValue(`exit=1\nstdout with TOKEN=secret`);

    const tools = createProjectTools(
      context,
      `.`,
      () => undefined,
      summary => {
        seen.push(summary);
      },
    );

    await tools[`run`]?.execute({ command: `bun test --token=secret` });
    await tools[`run`]?.execute({ command: `echo hi` });

    expect(run).toHaveBeenCalledTimes(2);
    expect(seen).toStrictEqual([{ code: 1, kind: `test`, name: `Тесты`, status: `failed` }]);
    expect(JSON.stringify(seen)).not.toContain(`secret`);
    expect(JSON.stringify(seen)).not.toContain(`TOKEN`);
    expect(JSON.stringify(seen)).not.toContain(`stdout`);

    run.mockRestore();
  });

  it(`records an unknown check when the mocked run throws`, async () => {
    const seen: WorkspaceCheckSummary[] = [];
    const run = vi.spyOn(Workspace, `run`).mockRejectedValue(new Error(`spawn failed`));

    const tools = createProjectTools(
      context,
      `.`,
      () => undefined,
      summary => {
        seen.push(summary);
      },
    );

    await expect(tools[`run`]?.execute({ command: `bun test` })).rejects.toThrow(`spawn failed`);

    expect(seen).toStrictEqual([{ kind: `test`, name: `Тесты`, status: `unknown` }]);

    run.mockRestore();
  });
});
