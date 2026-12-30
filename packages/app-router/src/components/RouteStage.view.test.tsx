/* @vitest-environment jsdom */
/* eslint-disable @typescript-eslint/no-floating-promises */
import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { describe, expect, it, vi } from "vitest";

import { RouteStageView, type RouteStageViewProps } from "./RouteStage.view";

vi.mock(`@snappy/browser`, () => ({ Keyboard: { coverBottomLeftRadius: vi.fn() } }));
vi.mock(`@snappy/platform`, () => ({ Platform: () => `web` }));
vi.mock(`./RouteStage.module.scss`, () => ({ default: new Proxy({}, { get: (_target, key) => String(key) }) }));
vi.mock(`./StageFade`, () => ({ StageFade: () => undefined }));

describe(`RouteStageView`, () => {
  it(`keeps cached tab lanes out of keyboard and accessibility navigation`, () => {
    const noop = () => undefined;

    const props: RouteStageViewProps = {
      baseRef: undefined,
      children: undefined,
      content: false,
      contentRef: createRef<HTMLDivElement>(),
      cornerRadius: 0,
      coverItems: [],
      hostRef: createRef<HTMLDivElement>(),
      index: 1,
      inRef: createRef<HTMLDivElement>(),
      laneCount: 3,
      laneRef: createRef<HTMLDivElement>(),
      lanes: [
        { node: <button type="button">Dashboard action</button>, path: `/app` },
        { node: <button type="button">Billing action</button>, path: `/app/billing` },
        { node: <button type="button">Settings action</button>, path: `/app/settings` },
      ],
      nested: false,
      outgoingNode: undefined,
      outRef: createRef<HTMLDivElement>(),
      overlayClosing: false,
      overlayEntering: false,
      overlayOpen: false,
      overlayRef: createRef<HTMLDivElement>(),
      pageDockRef: noop,
      pageHostDimmed: false,
      pageNode: undefined,
      paneRef: createRef<HTMLDivElement>(),
      scrollPaddingBottom: `0px`,
      shellDockRef: noop,
      shellFadeMinHeight: `0px`,
      slide: true,
      stage: {
        contentRef: createRef<HTMLDivElement>(),
        insets: {
          dockPad: `0px`,
          page: { fadeMinHeight: `0px`, scrollPad: `0px` },
          shell: { fadeMinHeight: `0px`, scrollPad: `0px` },
        },
        layer: undefined,
        motion: {
          flipAnimating: false,
          phase: { closing: false, entering: false },
          setFlipAnimating: noop,
          setPhase: noop,
        },
        pageDock: undefined,
        pageDockRef: noop,
        registerChrome: () => noop,
        shellDock: undefined,
        shellDockRef: noop,
        shellPassive: false,
        track: { index: 1, live: { subscribe: () => noop } },
      },
    };

    render(<RouteStageView {...props} />);

    const active = screen.getByRole(`button`, { name: `Billing action` });
    expect(active.closest(`.pageLane`)?.getAttribute(`inert`)).toBeNull();
    expect(active.closest(`.pageLane`)?.getAttribute(`aria-hidden`)).toBeNull();
    expect(screen.queryByRole(`button`, { name: `Dashboard action` })).toBeNull();
    expect(screen.queryByRole(`button`, { name: `Settings action` })).toBeNull();

    const lanes = document.querySelectorAll(`.pageLane`);
    expect(lanes[0]?.getAttribute(`aria-hidden`)).toBe(`true`);
    expect(lanes[0]?.hasAttribute(`inert`)).toBe(true);
    expect(lanes[2]?.getAttribute(`aria-hidden`)).toBe(`true`);
    expect(lanes[2]?.hasAttribute(`inert`)).toBe(true);
  });
});
