import { describe, expect, it } from "vitest";

import { BattleSimulation, SIMULATION_HZ } from "./BattleSimulation";
import { DEFAULT_BATTLE_CONFIG } from "./battleConfig";
import type { BattleConfig, FrameInput, PlayerInput } from "./types";

const NONE: PlayerInput = {
  left: false,
  right: false,
  jumpPressed: false,
  attackPressed: false,
};

const input = (
  frame: number,
  player1: Partial<PlayerInput> = {},
  player2: Partial<PlayerInput> = {},
): FrameInput => ({
  frame,
  player1: { ...NONE, ...player1 },
  player2: { ...NONE, ...player2 },
});

const closeRangeConfig = (overrides: Partial<BattleConfig["fighter"]["attack"]> = {}): BattleConfig => ({
  ...DEFAULT_BATTLE_CONFIG,
  player1StartX: 250,
  player2StartX: 300,
  fighter: {
    ...DEFAULT_BATTLE_CONFIG.fighter,
    attack: {
      ...DEFAULT_BATTLE_CONFIG.fighter.attack,
      ...overrides,
    },
  },
});

const advance = (simulation: BattleSimulation, from: number, through: number): void => {
  for (let frame = from; frame <= through; frame += 1) {
    simulation.step(input(frame));
  }
};

describe("BattleSimulation", () => {
  it("runs at 30 Hz and rejects skipped simulation frames", () => {
    const simulation = new BattleSimulation();
    expect(simulation.simulationHz).toBe(SIMULATION_HZ);
    expect(SIMULATION_HZ).toBe(30);
    expect(() => simulation.step(input(1))).toThrow("Expected frame 0");
  });

  it("only hits during the half-open active frame interval", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, { attackPressed: true }));
    advance(simulation, 1, 3);
    expect(simulation.snapshot.fighters[1].hp).toBe(100);

    simulation.step(input(4));
    expect(simulation.snapshot.fighters[1].hp).toBe(60);

    const recoveryOnly = new BattleSimulation(closeRangeConfig({ activeFrames: [20, 21] }));
    recoveryOnly.step(input(0, { attackPressed: true }));
    advance(recoveryOnly, 1, 11);
    expect(recoveryOnly.snapshot.fighters[1].hp).toBe(100);
  });

  it("an attack instance can hit a target only once", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, { attackPressed: true }));
    advance(simulation, 1, 5);
    expect(simulation.snapshot.fighters[1].hp).toBe(60);
  });

  it("does not restart an attack from a held attack input", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    for (let frame = 0; frame < 20; frame += 1) {
      simulation.step(input(frame, { attackPressed: true }));
    }
    expect(simulation.snapshot.fighters[1].hp).toBe(60);
  });

  it("mirrors the hitbox when facing left", () => {
    const rightFacing = new BattleSimulation(closeRangeConfig());
    rightFacing.step(input(0, { attackPressed: true }));
    advance(rightFacing, 1, 4);
    const rightBox = rightFacing.getHitbox("player1");

    const leftFacing = new BattleSimulation({
      ...closeRangeConfig(),
      player1StartX: 350,
      player2StartX: 300,
    });
    leftFacing.step(input(0, { attackPressed: true }));
    advance(leftFacing, 1, 4);
    const leftBox = leftFacing.getHitbox("player1");

    expect(rightBox?.x).toBeCloseTo(253.45);
    expect(leftBox?.x).toBeCloseTo(350 - 3.45 - 70.22);
  });

  it("settles simultaneous hits without player processing order deciding the result", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, { attackPressed: true }, { attackPressed: true }));
    advance(simulation, 1, 4);
    const [player1, player2] = simulation.snapshot.fighters;
    expect([player1.hp, player2.hp]).toEqual([60, 60]);
    expect([player1.state, player2.state]).toEqual(["hitstun", "hitstun"]);
    expect([player1.vx, player2.vx]).toEqual([-3, 3]);
  });

  it("applies hitstun and knockback away from the attacker", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, { attackPressed: true }));
    advance(simulation, 1, 4);
    const target = simulation.snapshot.fighters[1];
    expect(target.state).toBe("hitstun");
    expect(target.vx).toBe(3);
    expect(target.hitstunRemaining).toBe(8);
  });

  it("keeps fighters inside the stage and lands jumps on the ground", () => {
    const simulation = new BattleSimulation();
    for (let frame = 0; frame < 100; frame += 1) {
      simulation.step(input(frame, { left: true }));
    }
    expect(simulation.getHurtbox("player1").x).toBeGreaterThanOrEqual(0);

    simulation.reset();
    simulation.step(input(0, { jumpPressed: true }));
    advance(simulation, 1, 30);
    const player1 = simulation.snapshot.fighters[0];
    expect(player1.y).toBe(DEFAULT_BATTLE_CONFIG.groundY);
    expect(player1.vy).toBe(0);
  });

  it("clamps health to zero and prevents a KO fighter from acting", () => {
    const simulation = new BattleSimulation(closeRangeConfig({ damage: 150 }));
    simulation.step(input(0, { attackPressed: true }));
    advance(simulation, 1, 4);
    expect(simulation.snapshot.fighters[1].hp).toBe(0);
    expect(simulation.snapshot.fighters[1].state).toBe("ko");
    const x = simulation.snapshot.fighters[1].x;
    simulation.step(input(5, {}, { left: true, jumpPressed: true, attackPressed: true }));
    expect(simulation.snapshot.fighters[1].x).toBe(x);
    expect(simulation.snapshot.fighters[1].state).toBe("ko");
  });

  it("restores the complete initial state on reset", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    const initial = simulation.snapshot;
    simulation.step(input(0, { right: true, jumpPressed: true }));
    simulation.reset();
    expect(simulation.snapshot).toEqual(initial);
    expect(simulation.snapshot.frame).toBe(-1);
  });

  it("produces identical snapshots from identical input sequences", () => {
    const first = new BattleSimulation(closeRangeConfig());
    const second = new BattleSimulation(closeRangeConfig());
    for (let frame = 0; frame < 20; frame += 1) {
      const frameInput = input(frame, {
        right: frame < 3,
        attackPressed: frame === 3,
      });
      first.step(frameInput);
      second.step(frameInput);
    }
    expect(first.snapshot).toEqual(second.snapshot);
  });

  it("keeps the verified hitstun duration explicitly confirmed", () => {
    expect(DEFAULT_BATTLE_CONFIG.fighter.attack.provenance.hitstun).toBe("confirmed");
  });

  it("completes the move, attack, hit, KO, and reset MVP loop", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    let frame = 0;

    simulation.step(input(frame++, { left: true }));
    expect(simulation.snapshot.fighters[0].state).toBe("walk");

    for (let attack = 0; attack < 3; attack += 1) {
      simulation.step(input(frame++, { attackPressed: true }));
      for (let actionFrame = 1; actionFrame < 13; actionFrame += 1) {
        simulation.step(input(frame++));
      }
      if (attack < 2) {
        for (let chaseFrame = 0; chaseFrame < 6; chaseFrame += 1) {
          simulation.step(input(frame++, { right: true }));
        }
      }
    }

    expect(simulation.snapshot.fighters[1].hp).toBe(0);
    expect(simulation.snapshot.fighters[1].state).toBe("ko");

    simulation.reset();
    expect(simulation.snapshot.frame).toBe(-1);
    expect(simulation.snapshot.fighters.map(({ hp, state }) => ({ hp, state })))
      .toEqual([
        { hp: 100, state: "idle" },
        { hp: 100, state: "idle" },
      ]);
  });
});
