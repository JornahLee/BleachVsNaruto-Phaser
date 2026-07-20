import { describe, expect, it, vi } from "vitest";

import { FixedStepDriver } from "./FixedStepDriver";

describe("FixedStepDriver", () => {
  it("runs zero, one, or multiple simulation steps from render deltas", () => {
    const step = vi.fn();
    const driver = new FixedStepDriver(1000 / 30, step);

    driver.update(16);
    expect(step).toHaveBeenCalledTimes(0);

    driver.update(18);
    expect(step).toHaveBeenCalledTimes(1);

    driver.update(100);
    expect(step).toHaveBeenCalledTimes(4);
  });

  it("drops accumulated render time on reset", () => {
    const step = vi.fn();
    const driver = new FixedStepDriver(1000 / 30, step);

    driver.update(30);
    driver.reset();
    driver.update(4);

    expect(step).not.toHaveBeenCalled();
  });
});
