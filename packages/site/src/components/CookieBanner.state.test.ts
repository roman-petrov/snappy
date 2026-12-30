/* @vitest-environment jsdom */
/* eslint-disable unicorn/no-document-cookie */
/* eslint-disable @typescript-eslint/require-await */
import { CookieConsent } from "@snappy/ui-core";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { useCookieBannerState } from "./CookieBanner.state";

vi.stubGlobal(`cookieStore`, {
  set: async ({ name, path, value }: { name: string; path: string; value: string }) => {
    document.cookie = `${name}=${value}; path=${path}`;
  },
});

const clearConsent = () => {
  document.cookie = `cookie-consent=; max-age=0; path=/`;
};

describe(`useCookieBannerState`, () => {
  it(`shows the banner when consent was not given yet`, () => {
    clearConsent();
    const { result } = renderHook(useCookieBannerState);

    expect(result.current.visible).toBe(true);
  });

  it(`does not show the banner when consent was already given`, () => {
    CookieConsent.accept();
    const { result } = renderHook(useCookieBannerState);

    expect(result.current.visible).toBe(false);
  });

  it(`closes without analytics consent`, () => {
    clearConsent();
    const { result } = renderHook(useCookieBannerState);
    act(() => result.current.dismiss());
    expect(result.current.visible).toBe(false);
    expect(CookieConsent.given()).toBe(false);
  });

  it(`hides the banner and stores consent after accept`, () => {
    clearConsent();
    const { result } = renderHook(useCookieBannerState);

    act(() => {
      result.current.accept();
    });

    expect(result.current.visible).toBe(false);
    expect(CookieConsent.given()).toBe(true);
  });
});
