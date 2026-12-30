/* @vitest-environment jsdom */
import { Language } from "@snappy/ui";
import { WorkspaceExamples } from "@snappy/workspace-examples";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ signedIn: true }));
const stage = vi.hoisted(() => ({ shellPassive: false }));

await vi.doMock(`@snappy/app-router`, () => ({ useRouterGo: () => vi.fn(), useRouteStage: () => stage }));

await vi.doMock(`../../../data`, () => ({
  r: {
    auth: () => session.signedIn,
    onReconnect: () => () => undefined,
    settings: () => [undefined, vi.fn()],
    tasks: {
      create: vi.fn(),
      events: { on: () => () => undefined },
      list: async () => {
        await Promise.resolve();

        return { next: undefined, tasks: [] };
      },
      plugins: async () => {
        await Promise.resolve();

        return [];
      },
      projects: {
        create: vi.fn(),
        list: async () => {
          await Promise.resolve();

          return [];
        },
      },
      stop: vi.fn(),
    },
  },
}));

const { ExampleDraft: exampleDraft } = await import(`../core`);
const { useWorkspaceState } = await import(`./Workspace.state`);

const mountComposer = () => {
  const host = document.createElement(`div`);
  const field = document.createElement(`textarea`);
  host.id = `composer`;
  host.append(field);
  document.body.append(host);

  return field;
};

const pressSlash = (target: EventTarget) => {
  target.dispatchEvent(new KeyboardEvent(`keydown`, { bubbles: true, key: `/` }));
};

const resetBoard = () => {
  cleanup();
  document.body.replaceChildren();
  stage.shellPassive = false;
  session.signedIn = true;
  exampleDraft.clear();
  window.location.hash = ``;
};

describe(`useWorkspaceState`, () => {
  it(`loads a landing example only once as an editable draft`, () => {
    resetBoard();
    window.history.replaceState(undefined, ``, `?example=flight-day`);
    const hook = renderHook(useWorkspaceState);
    expect(hook.result.current.draft).toBe(WorkspaceExamples.label(`flight-day`, Language.locale()));
    hook.unmount();
    expect(renderHook(useWorkspaceState).result.current.draft).toBe(``);
    resetBoard();
  });

  it(`restores the example after a signed-out redirect and consumes it once`, () => {
    resetBoard();
    window.history.replaceState(undefined, ``, `?example=flight-night`);
    exampleDraft.remember();
    session.signedIn = false;
    const signedOut = renderHook(useWorkspaceState);
    expect(signedOut.result.current.draft).toBe(``);
    signedOut.unmount();

    window.history.replaceState(undefined, ``, window.location.pathname);
    session.signedIn = true;
    const signedIn = renderHook(useWorkspaceState);
    expect(signedIn.result.current.draft).toBe(WorkspaceExamples.get(`flight-night`, Language.locale()));
    signedIn.unmount();
    expect(renderHook(useWorkspaceState).result.current.draft).toBe(``);
    resetBoard();
  });

  it(`does not focus the composer or steal slash while a cover is open`, () => {
    resetBoard();
    stage.shellPassive = true;
    const field = mountComposer();
    const board = document.createElement(`button`);
    document.body.append(board);
    board.focus();

    renderHook(useWorkspaceState);
    pressSlash(board);

    expect(document.activeElement).toBe(board);
    expect(document.activeElement).not.toBe(field);
    resetBoard();
  });

  it(`does not steal search focus when the cover closes`, () => {
    resetBoard();
    stage.shellPassive = true;
    const field = mountComposer();
    const search = document.createElement(`input`);
    document.body.append(search);
    const hook = renderHook(useWorkspaceState);

    search.focus();
    stage.shellPassive = false;
    hook.rerender();

    expect(document.activeElement).toBe(search);
    expect(document.activeElement).not.toBe(field);
    resetBoard();
  });

  it(`leaves the projects page for the same draft when starting a task`, async () => {
    resetBoard();
    window.history.replaceState(undefined, ``, `#projects`);
    const field = mountComposer();
    const hook = renderHook(useWorkspaceState);
    expect(hook.result.current.panel).toBe(`projects`);
    act(() => hook.result.current.setDraft(`draft`));
    act(() => hook.result.current.openDraft());
    await waitFor(() => {
      expect(hook.result.current.panel).toBe(`works`);
    });
    expect(document.activeElement).toBe(field);
    expect(hook.result.current.draft).toBe(`draft`);
    resetBoard();
  });

  it(`consumes the mobile compose shortcut and focuses the draft`, () => {
    resetBoard();
    const field = mountComposer();
    window.history.replaceState(undefined, ``, `#composer`);
    renderHook(useWorkspaceState);
    expect(document.activeElement).toBe(field);
    expect(window.location.hash).toBe(``);
    resetBoard();
  });

  it(`focuses the composer on slash when the works board is active`, () => {
    resetBoard();
    const field = mountComposer();
    const board = document.createElement(`button`);
    document.body.append(board);
    board.focus();

    renderHook(useWorkspaceState);
    expect(document.activeElement).toBe(board);
    pressSlash(board);

    expect(document.activeElement).toBe(field);
    resetBoard();
  });
});
