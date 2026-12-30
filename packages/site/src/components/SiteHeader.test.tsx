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

const { SiteHeader } = await import(`./SiteHeader`);
const menuButton = (container: HTMLElement) => within(container).getByRole(`button`, { name: /^(?:Menu|Меню)$/u });

describe(`SiteHeader`, () => {
  it(`opens a modal menu, traps focus, and restores it on Escape`, () => {
    const { container } = render(<SiteHeader />);
    const opener = menuButton(container);

    opener.focus();
    fireEvent.click(opener);

    const dialog = within(document.body).getByRole(`dialog`);
    expect(container.contains(dialog)).toBe(false);
    const items = [...dialog.querySelectorAll<HTMLElement>(`a[href], button:not([disabled])`)];
    const [first] = items;
    const last = items.at(-1);

    expect(dialog.getAttribute(`aria-modal`)).toBe(`true`);
    expect(opener.getAttribute(`aria-expanded`)).toBe(`true`);
    expect(first).toBeDefined();
    expect(document.activeElement).toBe(first);

    last?.focus();
    fireEvent.keyDown(window, { key: `Tab` });

    expect(document.activeElement).toBe(first);

    fireEvent.keyDown(window, { key: `Escape` });

    expect(within(document.body).queryByRole(`dialog`)).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it(`keeps the desktop section nav out of the dialog pattern`, () => {
    const { container } = render(<SiteHeader />);

    expect(within(document.body).queryByRole(`dialog`)).toBeNull();
    expect(container.querySelector(`nav`)?.getAttribute(`role`)).toBeNull();
  });
});
