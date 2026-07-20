import { describe, expect, it } from "vitest";

import { BattleSimulation, SIMULATION_HZ } from "./BattleSimulation";

describe("BattleSimulation boundary", () => {
  it("declares the planned fixed simulation frequency", () => {
    expect(new BattleSimulation().simulationHz).toBe(SIMULATION_HZ);
    expect(SIMULATION_HZ).toBe(30);
  });
});
