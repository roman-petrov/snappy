/* @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));

const { tUi } = await import(`../Locales`);
const { GuidedBrief } = await import(`./GuidedBrief`);

describe(`GuidedBrief`, () => {
  it(`inserts a brief on Enter without submitting the enclosing composer`, () => {
    const onInsertDraft = vi.fn();
    const onSubmit = vi.fn();
    render(
      <form onSubmit={onSubmit}>
        <GuidedBrief fields={[`Topic`, `Level`]} onInsertDraft={onInsertDraft} title="Study brief" />
      </form>,
    );
    fireEvent.click(screen.getByRole(`button`, { name: tUi(`guidedBrief`) }));
    const field = screen.getByRole(`textbox`, { name: `Topic` });
    fireEvent.change(field, { target: { value: ` Probability  ` } });

    expect(fireEvent.keyDown(field, { key: `Enter` })).toBe(false);
    expect(onInsertDraft).toHaveBeenCalledExactlyOnceWith(`Study brief\nTopic · Probability`);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByRole(`textbox`, { name: `Level` })).toBeNull();
    cleanup();
  });
});
