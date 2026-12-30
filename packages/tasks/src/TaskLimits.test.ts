/* eslint-disable unicorn/no-null */
import { describe, expect, it } from "vitest";

import { TaskLimits } from "./TaskLimits";

const { budgetExceeded, budgetExhausted, delegateRefusal } = TaskLimits;

describe(`delegateRefusal`, () => {
  it(`returns no reason while delegation stays inside the limits`, () => {
    expect(delegateRefusal(7, 7, 31)).toBeUndefined();
  });

  it(`names the depth, child and user-child limits`, () => {
    expect(delegateRefusal(8, 0, 0)).toContain(`глубина`);
    expect(delegateRefusal(0, 8, 0)).toContain(`дочерних`);
    expect(delegateRefusal(0, 0, 32)).toContain(`лимит`);
  });
});

describe(`budgetExhausted`, () => {
  it(`ignores an unset budget and blocks when spend reaches the limit`, () => {
    expect(budgetExhausted(42, null)).toBe(false);
    expect(budgetExhausted(41, 42)).toBe(false);
    expect(budgetExhausted(42, 42)).toBe(true);
  });
});

describe(`budgetExceeded`, () => {
  it(`flags only spend above a set budget`, () => {
    expect(budgetExceeded(42, 42)).toBe(false);
    expect(budgetExceeded(43, 42)).toBe(true);
    expect(budgetExceeded(100, null)).toBe(false);
  });
});
