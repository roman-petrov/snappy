/* @vitest-environment jsdom */
import { describe, expect, it, vi } from "vitest";

import { PopupViewport } from "./PopupViewport";

describe(`PopupViewport`, () => {
  it(`anchors a growing menu above the trigger and keeps it inside the right edge`, () => {
    try {
      vi.stubGlobal(`innerHeight`, 720);
      vi.stubGlobal(`visualViewport`, { height: 720, offsetLeft: 0, offsetTop: 0, width: 1024 });
      const rect = new DOMRect(900, 660, 100, 40);
      const { openUp, style } = PopupViewport.placement(rect, false, 392, 520);
      expect(openUp).toBe(true);
      expect(style).toMatchObject({ bottom: 64, left: 624, maxHeight: 520, top: `auto` });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it(`fits a mobile sheet above the keyboard after viewport scrolling`, () => {
    try {
      vi.stubGlobal(`innerHeight`, 800);
      vi.stubGlobal(`visualViewport`, { height: 350, offsetLeft: 0, offsetTop: 50, width: 390 });
      const { style } = PopupViewport.placement(new DOMRect(), true, 288, 360);
      expect(style).toStrictEqual({ bottom: 400, maxHeight: `min(80dvh, 342px)` });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
