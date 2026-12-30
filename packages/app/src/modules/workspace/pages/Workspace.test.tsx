/* @vitest-environment jsdom */
import { cleanup, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const stage = vi.hoisted(() => ({ shellPassive: false }));

await vi.doMock(`@snappy/app-router`, () => ({ useRouteStage: () => stage }));

await vi.doMock(`./Workspace.state`, () => ({ useWorkspaceState: () => ({ draft: `сохранённый черновик` }) }));

await vi.doMock(`./Workspace.view`, () => ({
  WorkspaceView: ({ draft }: { draft: string }) => <button type="button">{draft}</button>,
}));

const { Workspace } = await import(`./Workspace`);

const resetStage = () => {
  cleanup();
  stage.shellPassive = false;
};

describe(`Workspace`, () => {
  it(`exposes the board while the shell is active`, () => {
    resetStage();
    stage.shellPassive = false;
    const { getByRole } = render(<Workspace />);
    const board = getByRole(`button`, { name: `сохранённый черновик` });

    expect(board.closest(`[inert]`)).toBeNull();
    resetStage();
  });

  it(`hides the preserved board from focus and assistive tech while a cover is open`, () => {
    resetStage();
    stage.shellPassive = true;
    const { container, queryByRole } = render(<Workspace />);
    const board = container.querySelector(`button`);
    const shell = board?.parentElement;

    expect(queryByRole(`button`, { hidden: true, name: `сохранённый черновик` })).toBe(board);
    expect(shell?.hasAttribute(`inert`)).toBe(true);
    expect(shell?.getAttribute(`aria-hidden`)).toBe(`true`);
    expect(board?.textContent).toBe(`сохранённый черновик`);
    resetStage();
  });

  it(`restores the same board state when the cover closes`, () => {
    resetStage();
    stage.shellPassive = true;
    const view = render(<Workspace />);
    const board = view.container.querySelector(`button`);

    expect(board?.parentElement?.hasAttribute(`inert`)).toBe(true);

    stage.shellPassive = false;
    view.rerender(<Workspace />);

    expect(view.getByRole(`button`, { name: `сохранённый черновик` })).toBe(board);
    expect(view.container.querySelector(`[inert]`)).toBeNull();
    resetStage();
  });
});
