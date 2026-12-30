/* @vitest-environment jsdom */
/* eslint-disable @typescript-eslint/no-floating-promises */

import { _ } from "@snappy/core";
import { fireEvent, render, within } from "@testing-library/react";
import { createRef, type ReactElement } from "react";
import { describe, expect, it, vi } from "vitest";

import { Tap } from "./Tap";

const renderTap = (ui: ReactElement) => render(ui);
const navigate = vi.fn();

const { bridgeState, vibrateTrigger } = vi.hoisted(() => ({
  bridgeState: { available: false },
  vibrateTrigger: vi.fn(),
}));

vi.mock(`@snappy/app-router`, () => ({ useRouterGo: () => navigate, useRouterHref: () => (path: string) => path }));
vi.mock(import(`@snappy/platform`), () => ({
  Bridge: {
    get available() {
      return bridgeState.available;
    },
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
  Platform: () => (bridgeState.available ? `native` : `desktop-web`),
  Vibrate: { trigger: vibrateTrigger },
}));

describe(`Tap`, () => {
  it(`exposes control state and the native button ref`, () => {
    const buttonRef = createRef<HTMLButtonElement>();

    const { container } = renderTap(
      <Tap ariaCurrent="page" ariaKeyShortcuts="/" ariaLabel="Open draft" ariaPressed buttonRef={buttonRef}>
        /
      </Tap>,
    );

    const button = within(container).getByRole(`button`, { name: `Open draft`, pressed: true });

    expect(button.getAttribute(`aria-current`)).toBe(`page`);
    expect(button.getAttribute(`aria-keyshortcuts`)).toBe(`/`);
    expect(buttonRef.current).toBe(button);
  });

  it(`navigates on link click for spa path`, () => {
    navigate.mockReset();
    bridgeState.available = false;
    const { container } = renderTap(<Tap link="/dashboard">Open</Tap>);

    fireEvent.click(within(container).getByRole(`link`));

    expect(navigate).toHaveBeenCalledWith(`/dashboard`);
  });

  it(`does not navigate on disabled link click`, () => {
    navigate.mockReset();
    bridgeState.available = false;
    const { container } = renderTap(
      <Tap disabled link="/dashboard">
        Open
      </Tap>,
    );

    fireEvent.click(within(container).getByRole(`link`));

    expect(navigate).not.toHaveBeenCalled();
  });

  it(`removes the destination and prevents disabled external links`, () => {
    const { container } = renderTap(
      <Tap disabled link={{ href: _.https(`example.com`) }}>
        External
      </Tap>,
    );

    const link = within(container).getByRole(`link`);

    expect(link.hasAttribute(`href`)).toBe(false);
    fireEvent.click(link);
    expect(link.getAttribute(`aria-disabled`)).toBe(`true`);
  });

  it(`renders as button when link is not set`, () => {
    const { container } = renderTap(<Tap>Click</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3"
          type="button"
        >
          Click
        </button>
      </div>
    `);
  });

  it(`renders as link when link is set and bridge is not available`, () => {
    bridgeState.available = false;
    const { container } = renderTap(<Tap link="/foo">Go</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <a
          class="_root_fa81c3"
          href="/foo"
        >
          Go
        </a>
      </div>
    `);
  });

  it(`renders as link with href when link is external object`, () => {
    bridgeState.available = false;
    const { container } = renderTap(<Tap link={{ href: _.https(`example.com`) }}>External</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <a
          class="_root_fa81c3"
          href="https://example.com"
        >
          External
        </a>
      </div>
    `);
  });

  it(`passes rel and target for external link`, () => {
    bridgeState.available = false;
    const { container } = renderTap(
      <Tap link={{ href: _.https(`x.com`), rel: `noopener`, target: `_blank` }}>Link</Tap>,
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <a
          class="_root_fa81c3"
          href="https://x.com"
          rel="noopener"
          target="_blank"
        >
          Link
        </a>
      </div>
    `);
  });

  it(`renders hash link with href and does not call navigate on click`, () => {
    navigate.mockReset();
    bridgeState.available = false;
    const { container } = renderTap(<Tap link="#features">Section</Tap>);

    expect(container.querySelector(`a`)?.getAttribute(`href`)).toBe(`#features`);

    fireEvent.click(within(container).getByRole(`link`));

    expect(navigate).not.toHaveBeenCalled();
  });

  it(`does not call navigate on external link click`, () => {
    navigate.mockReset();
    bridgeState.available = false;
    const { container } = renderTap(<Tap link={{ href: _.https(`example.com`) }}>External</Tap>);

    fireEvent.click(within(container).getByRole(`link`));

    expect(navigate).not.toHaveBeenCalled();
  });

  it(`calls both navigate and onClick when link is spa path and onClick is provided`, () => {
    navigate.mockReset();
    const onClick = vi.fn();
    bridgeState.available = false;
    const { container } = renderTap(
      <Tap link="/settings" onClick={onClick}>
        Settings
      </Tap>,
    );

    fireEvent.click(within(container).getByRole(`link`));

    expect(navigate).toHaveBeenCalledWith(`/settings`);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it(`renders as button when bridge is available and link is spa path`, () => {
    bridgeState.available = true;
    const { container } = renderTap(<Tap link="/foo">Go</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3"
          type="button"
        >
          Go
        </button>
      </div>
    `);
  });

  it(`calls navigate on button click when bridge is available and link is spa path`, () => {
    navigate.mockReset();
    bridgeState.available = true;
    const { container } = renderTap(<Tap link="/foo">Go</Tap>);

    fireEvent.click(within(container).getByRole(`button`));

    expect(navigate).toHaveBeenCalledWith(`/foo`);
  });

  it(`applies disabled to button`, () => {
    const { container } = renderTap(<Tap disabled>Click</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3"
          disabled=""
          type="button"
        >
          Click
        </button>
      </div>
    `);
  });

  it(`applies data-disabled to link when disabled`, () => {
    bridgeState.available = false;
    const { container } = renderTap(
      <Tap disabled link="/x">
        Link
      </Tap>,
    );

    expect(container).toMatchInlineSnapshot(`
      <div>
        <a
          aria-disabled="true"
          class="_root_fa81c3"
          data-disabled="true"
          role="link"
        >
          Link
        </a>
      </div>
    `);
  });

  it(`calls onClick on button click`, () => {
    const onClick = vi.fn();
    const { container } = renderTap(<Tap onClick={onClick}>Click</Tap>);

    fireEvent.click(within(container).getByRole(`button`));

    expect(onClick).toHaveBeenCalledTimes(1);
    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3"
          type="button"
        >
          Click
        </button>
      </div>
    `);
  });

  it(`calls Vibrate.trigger on pointer down when vibrate is provided`, () => {
    vibrateTrigger.mockReset();
    const onClick = vi.fn();

    const { container } = renderTap(
      <Tap onClick={onClick} vibrate="confirm">
        Click
      </Tap>,
    );

    fireEvent.pointerDown(within(container).getByRole(`button`));
    fireEvent.click(within(container).getByRole(`button`));

    expect(vibrateTrigger).toHaveBeenCalledWith(`confirm`);
    expect(vibrateTrigger).toHaveBeenCalledTimes(1);
  });

  it(`does not call Vibrate.trigger on pointer down when disabled`, () => {
    vibrateTrigger.mockReset();

    const { container } = renderTap(
      <Tap disabled vibrate="confirm">
        Click
      </Tap>,
    );

    fireEvent.pointerDown(within(container).getByRole(`button`));

    expect(vibrateTrigger).not.toHaveBeenCalled();
  });

  it(`passes tip to title`, () => {
    const { container } = renderTap(<Tap tip="Close dialog">X</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3"
          title="Close dialog"
          type="button"
        >
          X
        </button>
      </div>
    `);
  });

  it(`renders custom tips as an accessible label and data hint`, () => {
    const { container } = renderTap(
      <Tap customTip tip="Close dialog">
        X
      </Tap>,
    );

    const button = within(container).getByRole(`button`, { name: `Close dialog` });

    expect(button.getAttribute(`data-tip`)).toBe(`Close dialog`);
    expect(button.hasAttribute(`title`)).toBe(false);
  });

  it(`omits title when tip is not set`, () => {
    const { container } = renderTap(<Tap>X</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3"
          type="button"
        >
          X
        </button>
      </div>
    `);
  });

  it(`applies custom className`, () => {
    const { container } = renderTap(<Tap cn="extra">Click</Tap>);

    expect(container).toMatchInlineSnapshot(`
      <div>
        <button
          class="_root_fa81c3 extra"
          type="button"
        >
          Click
        </button>
      </div>
    `);
  });

  it(`uses submit type when submit is true`, () => {
    const { container } = renderTap(<Tap submit>Send</Tap>);

    expect(container.querySelector(`button`)?.getAttribute(`type`)).toBe(`submit`);
  });

  it(`renders tag attribute when tag is set`, () => {
    const { container } = renderTap(<Tap tag="nav.feed">Feed</Tap>);

    expect(container.querySelector(`button`)?.getAttribute(`tag`)).toBe(`nav.feed`);
  });

  it(`omits tag attribute when tag is not set`, () => {
    const { container } = renderTap(<Tap>Click</Tap>);

    expect(container.querySelector(`button`)?.hasAttribute(`tag`)).toBe(false);
  });
});
