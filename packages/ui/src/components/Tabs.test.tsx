/* @vitest-environment jsdom */
import { fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { Tabs } from "./Tabs";

describe(`Tabs`, () => {
  it(`selects the next option with ArrowRight`, () => {
    const onChange = vi.fn();

    const { container } = render(
      <Tabs
        onChange={onChange}
        options={[
          { label: `A`, title: `A`, value: `a` },
          { label: `B`, title: `B`, value: `b` },
        ]}
        value="a"
      />,
    );

    const first = within(container).getByRole(`tab`, { name: `A` });

    fireEvent.keyDown(first, { key: `ArrowRight` });

    expect(onChange).toHaveBeenCalledWith(`b`);
    expect(document.activeElement).toBe(within(container).getByRole(`tab`, { name: `B` }));
  });

  it(`keeps a tab stop when nothing is selected`, () => {
    const { container } = render(
      <Tabs
        onChange={vi.fn()}
        options={[
          { label: `A`, title: `A`, value: `a` },
          { label: `B`, title: `B`, value: `b` },
        ]}
        value=""
      />,
    );

    expect(within(container).getByRole(`tab`, { name: `A` }).tabIndex).toBe(0);
    expect(within(container).getByRole(`tab`, { name: `B` }).tabIndex).toBe(-1);
  });

  it(`moves focus without toggling in multiple mode`, () => {
    const onChange = vi.fn();

    const { container } = render(
      <Tabs
        isActive={item => item === `a`}
        onChange={onChange}
        options={[
          { label: `A`, title: `A`, value: `a` },
          { label: `B`, title: `B`, value: `b` },
        ]}
        value="a"
      />,
    );

    const first = within(container).getByRole(`button`, { name: `A`, pressed: true });

    fireEvent.keyDown(first, { key: `ArrowRight` });

    expect(onChange).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(within(container).getByRole(`button`, { name: `B` }));
    expect(within(container).getByRole(`button`, { name: `B` }).tabIndex).toBe(0);
  });
});
