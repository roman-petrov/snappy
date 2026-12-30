/* @vitest-environment jsdom */
import { fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

await vi.doMock(`@snappy/app-router`, () => ({
  useRouterGo: () => vi.fn(),
  useRouterHref: () => (path: string) => path,
}));
await vi.doMock(import(`@snappy/platform`), () => ({
  Bridge: {
    available: false,
    copyHtml: vi.fn(),
    copyImage: vi.fn(),
    externalReady: vi.fn(),
    externalReturnEvent: `snappy:external-return` as const,
    hapticImpact: vi.fn(),
    screenCornerRadius: vi.fn(() => 0),
    setBarStyle: vi.fn(),
    shakeEvent: `snappy:shake` as const,
    shareHtml: vi.fn(),
    shareImage: vi.fn(),
    systemDark: vi.fn(),
    systemThemeChangedEvent: `snappy:system-theme-changed` as const,
  },
  Platform: () => `desktop-web`,
  Vibrate: { trigger: vi.fn() },
}));

const { Checkbox } = await import(`./Checkbox`);

describe(`Checkbox`, () => {
  it(`exposes the label as the accessible name`, () => {
    const { container } = render(<Checkbox>Accept terms</Checkbox>);

    expect(within(container).getByRole(`checkbox`, { name: `Accept terms` })).toBeDefined();
  });

  it(`toggles from the label without following nested links`, () => {
    const onChange = vi.fn();

    const { container } = render(
      <Checkbox onChange={onChange}>
        Accept <a href="/terms">terms</a>
      </Checkbox>,
    );

    fireEvent.click(within(container).getByText(`Accept`));
    fireEvent.click(within(container).getByRole(`link`, { name: `terms` }));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});
