/* @vitest-environment jsdom */
import { render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { speech } = vi.hoisted(() => ({
  speech: {
    error: undefined as string | undefined,
    listening: false,
    speechSupported: true,
    start: vi.fn(),
    stop: vi.fn(),
  },
}));

await vi.doMock(`../hooks`, () => ({
  useIsMobile: () => false,
  useSpeechRecognition: () => speech,
  useToggleHaptic: () => undefined,
}));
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

const { TextInput } = await import(`./TextInput`);

describe(`TextInput`, () => {
  it(`hides the speech error until recognition fails`, () => {
    speech.error = undefined;
    const { container } = render(<TextInput onChange={vi.fn()} placeholder="Task" value="" />);

    expect(within(container).queryByRole(`alert`)).toBeNull();
  });

  it(`shows a localized accessible speech error after recognition fails`, () => {
    speech.error = `network`;
    const { container } = render(<TextInput onChange={vi.fn()} placeholder="Task" value="" />);
    const { textContent } = within(container).getByRole(`alert`);

    expect(
      textContent === `No network for speech recognition` || textContent === `Нет сети для распознавания речи`,
    ).toBe(true);
  });
});
