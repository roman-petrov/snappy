/* @vitest-environment jsdom */
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const paymentUrl = vi.fn().mockRejectedValue(new Error(`Offline`));
const preset = Number(`300`);
await vi.doMock(`@snappy/app-router`, () => ({ useRouterGo: () => vi.fn() }));
await vi.doMock(`../../../data`, () => ({
  r: { balance: () => undefined, billing: { paymentUrl }, config: () => ({ payment: { max: preset, min: 1 } }) },
}));
const { useBillingTopUpState } = await import(`./BillingTopUp.state`);
describe(`useBillingTopUpState`, () => {
  it(`flags custom amounts outside the configured range before submission`, () => {
    const { result } = renderHook(useBillingTopUpState);
    act(() => result.current.setMode(`custom`));
    act(() => result.current.setAmount(preset + 1));
    expect(result.current.error).toBe(`invalidAmount`);
    expect(result.current.outsideLimits).toBe(true);
    act(() => result.current.setAmount(preset));
    expect(result.current.error).toBeUndefined();
    expect(result.current.outsideLimits).toBe(false);
    cleanup();
  });

  it(`keeps selected amounts local until explicit submission and restores the form when the request fails`, async () => {
    const { result } = renderHook(useBillingTopUpState);
    act(() => result.current.selectPreset(preset));
    expect(result.current.selected).toBe(preset);
    act(() => result.current.setMode(`custom`));
    expect(result.current.selected).toBeUndefined();
    act(() => result.current.setMode(`presets`));
    expect(paymentUrl).not.toHaveBeenCalled();
    act(() => result.current.pay());
    await waitFor(() => expect(result.current.error).toBe(`payment`));
    expect(paymentUrl).toHaveBeenCalledTimes(1);
    expect(result.current.redirecting).toBe(false);
    cleanup();
  });
});
