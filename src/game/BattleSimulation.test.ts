import { describe, expect, it } from "vitest";

import { BattleSimulation, SIMULATION_HZ } from "./BattleSimulation";
import { DEFAULT_BATTLE_CONFIG } from "./battleConfig";
import type { BattleConfig, FrameInput, PlayerInput } from "./types";

const NONE: PlayerInput = {
  left: false,
  right: false,
  defend: false,
  attack: false,
  dash: false,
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

const closeRangeConfig = (overrides: Partial<BattleConfig["fighter"]["attacks"][number]> = {}): BattleConfig => ({
  ...DEFAULT_BATTLE_CONFIG,
  player1StartX: 250,
  player2StartX: 300,
  fighter: {
    ...DEFAULT_BATTLE_CONFIG.fighter,
    maxHp: 100,
    attacks: [
      { ...DEFAULT_BATTLE_CONFIG.fighter.attacks[0], ...overrides },
      DEFAULT_BATTLE_CONFIG.fighter.attacks[1],
      DEFAULT_BATTLE_CONFIG.fighter.attacks[2],
    ],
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

  it("does not restart after a held input completes the third stage", () => {
    const base = closeRangeConfig();
    const simulation = new BattleSimulation({
      ...base,
      fighter: { ...base.fighter, maxHp: 300 },
    });
    for (let frame = 0; frame < 70; frame += 1) {
      simulation.step(input(frame, { attack: true, attackPressed: frame === 0 }));
    }
    expect(simulation.snapshot.fighters[1].hp).toBe(140);
    expect(simulation.snapshot.fighters[0].state).toBe("idle");
  });

  it("executes only the first stage when attack is not held at the chain frame", () => {
    const simulation = new BattleSimulation();
    simulation.step(input(0, { attackPressed: true, attack: true }));
    advance(simulation, 1, 12);

    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "idle",
      attackStage: null,
      attackInstance: null,
    });
  });

  it("starts the sourced air attack instead of a ground combo while airborne", () => {
    const simulation = new BattleSimulation();
    simulation.step(input(0, { jumpPressed: true }));
    simulation.step(input(1, { attack: true, attackPressed: true }));

    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "airAttack",
      attackStage: null,
      airAttackUsed: true,
    });
  });

  it("allows only one air attack per jump and resets the limit on landing", () => {
    const simulation = new BattleSimulation();
    simulation.step(input(0, { jumpPressed: true }));
    simulation.step(input(1, { attack: true }));
    const firstInstance = simulation.snapshot.fighters[0].attackInstance;

    advance(simulation, 2, 12);
    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "jump",
      airAttackUsed: true,
      attackInstance: null,
    });

    simulation.step(input(13, { attack: true }));
    expect(simulation.snapshot.fighters[0].attackInstance).toBeNull();

    advance(simulation, 14, 30);
    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "idle",
      airAttackUsed: false,
    });

    simulation.step(input(31, { jumpPressed: true }));
    simulation.step(input(32, { attack: true }));
    expect(simulation.snapshot.fighters[0].attackInstance).not.toBe(firstInstance);
    expect(simulation.snapshot.fighters[0].state).toBe("airAttack");
  });

  it("keeps horizontal air control during the air attack", () => {
    const simulation = new BattleSimulation();
    simulation.step(input(0, { jumpPressed: true }));
    const startX = simulation.snapshot.fighters[0].x;
    simulation.step(input(1, { attack: true, right: true }));
    simulation.step(input(2, { left: true }));

    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "airAttack",
      x: startX,
      vx: -DEFAULT_BATTLE_CONFIG.fighter.moveSpeed,
    });
  });

  it("uses the air attack's configured hit, damage, hitstun, and knockback", () => {
    const base = closeRangeConfig();
    const simulation = new BattleSimulation({
      ...base,
      player1StartX: 250,
      player2StartX: 300,
      fighter: { ...base.fighter, maxHp: 200 },
    });
    simulation.step(input(0, { jumpPressed: true }));
    simulation.step(input(1, { attack: true }));
    advance(simulation, 2, 6);

    expect(simulation.snapshot.fighters[1]).toMatchObject({
      hp: 100,
      state: "hitstun",
      vx: 5,
      vy: 0,
      hitstunRemaining: 14,
    });
  });

  it("applies the existing guard rules to the air attack", () => {
    const base = closeRangeConfig();
    const simulation = new BattleSimulation({
      ...base,
      fighter: { ...base.fighter, maxHp: 200 },
    });
    simulation.step(input(0, { jumpPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 17; frame += 1) {
      simulation.step(input(frame, { attack: frame >= 12 }, { defend: true }));
    }

    expect(simulation.snapshot.fighters[1]).toMatchObject({
      hp: 190,
      state: "guardHit",
      guardHitRemaining: 8,
      vx: 5,
      vy: 0,
    });
  });

  it("keeps an air-attack input sequence deterministic", () => {
    const first = new BattleSimulation(closeRangeConfig());
    const second = new BattleSimulation(closeRangeConfig());
    for (let frame = 0; frame <= 20; frame += 1) {
      const frameInput = input(frame, {
        jumpPressed: frame === 0,
        attack: frame >= 1 && frame <= 12,
        right: frame >= 1 && frame <= 4,
      });
      first.step(frameInput);
      second.step(frameInput);
    }
    expect(first.snapshot).toEqual(second.snapshot);
  });

  it("runs the sourced shunpo movement window and recovery", () => {
    const simulation = new BattleSimulation();
    const startX = simulation.snapshot.fighters[0].x;
    simulation.step(input(0, { dash: true }));
    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "shunpo",
      actionFrame: 0,
      x: startX,
    });

    advance(simulation, 1, 11);
    expect(simulation.snapshot.fighters[0].x).toBe(
      startX + DEFAULT_BATTLE_CONFIG.fighter.shunpo.movementX * 11,
    );
    advance(simulation, 12, 14);
    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "idle",
      actionFrame: 0,
    });
  });

  it("continues gravity during an air shunpo and does not end it on landing", () => {
    const simulation = new BattleSimulation({
      ...DEFAULT_BATTLE_CONFIG,
      fighter: { ...DEFAULT_BATTLE_CONFIG.fighter, jumpSpeed: 4 },
    });
    simulation.step(input(0, { jumpPressed: true }));
    simulation.step(input(1, { dash: true }));
    expect(simulation.snapshot.fighters[0].state).toBe("shunpo");

    advance(simulation, 2, 10);
    expect(simulation.snapshot.fighters[0]).toMatchObject({
      y: DEFAULT_BATTLE_CONFIG.groundY,
      state: "shunpo",
    });
    advance(simulation, 11, 15);
    expect(simulation.snapshot.fighters[0].state).toBe("idle");
  });

  it("locks shunpo facing, clamps its movement, and allows a normal hit to interrupt", () => {
    const boundary = new BattleSimulation({
      ...DEFAULT_BATTLE_CONFIG,
      player1StartX: 560,
      player2StartX: 580,
    });
    boundary.step(input(0, { dash: true }));
    advance(boundary, 1, 10);
    expect(boundary.getHurtbox("player1").x + boundary.getHurtbox("player1").width)
      .toBeLessThanOrEqual(boundary.config.width);

    const hit = new BattleSimulation(closeRangeConfig({ activeFrames: [0, 1] }));
    hit.step(input(0, { dash: true }, { attackPressed: true }));
    expect(hit.snapshot.fighters[0].state).toBe("hitstun");
  });

  it("can restart a held shunpo after recovery and stays deterministic", () => {
    const first = new BattleSimulation();
    const second = new BattleSimulation();
    for (let frame = 0; frame <= 15; frame += 1) {
      const frameInput = input(frame, { dash: true });
      first.step(frameInput);
      second.step(frameInput);
    }
    expect(first.snapshot).toEqual(second.snapshot);
    expect(first.snapshot.fighters[0]).toMatchObject({
      state: "shunpo",
      actionFrame: 0,
    });
  });

  it("does not start shunpo from attack, defend, hitstun, or KO", () => {
    const attacking = new BattleSimulation();
    attacking.step(input(0, { attackPressed: true }));
    attacking.step(input(1, { dash: true }));
    expect(attacking.snapshot.fighters[0].state).toBe("attack");

    const defending = new BattleSimulation();
    defending.step(input(0, { defend: true }));
    defending.step(input(1, { defend: true, dash: true }));
    expect(defending.snapshot.fighters[0].state).toBe("defend");

    const disabled = new BattleSimulation(closeRangeConfig({
      activeFrames: [0, 1],
      damage: 100,
    }));
    disabled.step(input(0, { dash: true }, { attackPressed: true }));
    disabled.step(input(1, { dash: true }, { dash: true }));
    expect(disabled.snapshot.fighters[0].state).toBe("ko");
    expect(disabled.snapshot.fighters[1].state).toBe("attack");
  });

  it("chains through all three stages from held attack at both check frames", () => {
    const simulation = new BattleSimulation();
    const instances: number[] = [];
    for (let frame = 0; frame <= 18; frame += 1) {
      simulation.step(input(frame, { attack: true, attackPressed: frame === 0 }));
      const fighter = simulation.snapshot.fighters[0];
      if (fighter.attackInstance !== null && !instances.includes(fighter.attackInstance)) {
        instances.push(fighter.attackInstance);
      }
    }

    expect(simulation.snapshot.fighters[0]).toMatchObject({
      state: "attack",
      actionFrame: 0,
      attackStage: 3,
    });
    expect(instances).toEqual([1, 2, 3]);
  });

  it("uses each stage's configured hit, damage, and movement data", () => {
    const base = closeRangeConfig();
    const simulation = new BattleSimulation({
      ...base,
      fighter: { ...base.fighter, maxHp: 300 },
    });
    const startX = simulation.snapshot.fighters[0].x;
    for (let frame = 0; frame <= 25; frame += 1) {
      simulation.step(input(frame, { attack: true, attackPressed: frame === 0 }));
    }

    expect(simulation.snapshot.fighters[0].x).toBe(startX + 12);
    expect(simulation.snapshot.fighters[1]).toMatchObject({
      hp: 140,
      state: "hitstun",
      vx: 10,
      hitstunRemaining: 17,
    });
  });

  it.each([
    ["whiff", 420, false],
    ["hit", 300, false],
    ["guard", 300, true],
  ])("uses the same held-input chain rule after a %s", (_case, targetX, defend) => {
    const base = closeRangeConfig();
    const simulation = new BattleSimulation({ ...base, player2StartX: targetX });
    for (let frame = 0; frame <= 9; frame += 1) {
      simulation.step(input(
        frame,
        { attack: true, attackPressed: frame === 0 },
        { defend },
      ));
    }
    expect(simulation.snapshot.fighters[0].attackStage).toBe(2);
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

    expect(rightBox?.x).toBeCloseTo(256.45);
    expect(leftBox?.x).toBeCloseTo(347 - 3.45 - 70.22);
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

  it("guards overlapping attacks from either side without a facing check", () => {
    const front = new BattleSimulation(closeRangeConfig());
    front.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      front.step(input(frame, {}, { defend: true }));
    }
    expect(front.snapshot.fighters[1].hp).toBe(96);
    expect(front.snapshot.fighters[1].state).toBe("guardHit");

    const behind = new BattleSimulation({
      ...closeRangeConfig(),
      player1StartX: 300,
      player2StartX: 250,
    });
    behind.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      behind.step(input(frame, {}, { defend: true }));
    }
    expect(behind.snapshot.fighters[1].hp).toBe(96);
    expect(behind.snapshot.fighters[1].state).toBe("guardHit");
  });

  it("takes a normal hit when guard is absent or attack strength breaks guard", () => {
    const absent = new BattleSimulation(closeRangeConfig());
    absent.step(input(0, { attackPressed: true }));
    advance(absent, 1, 4);
    expect(absent.snapshot.fighters[1].hp).toBe(60);
    expect(absent.snapshot.fighters[1].state).toBe("hitstun");

    const broken = new BattleSimulation(closeRangeConfig({ guardStrength: 11 }));
    broken.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      broken.step(input(frame, {}, { defend: true }));
    }
    expect(broken.snapshot.fighters[1].hp).toBe(60);
    expect(broken.snapshot.fighters[1].state).toBe("hitstun");
  });

  it("uses configured chip damage, guard reaction, and horizontal knockback", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      simulation.step(input(frame, {}, { defend: true }));
    }
    const hitX = simulation.snapshot.fighters[1].x;
    expect(simulation.snapshot.fighters[1]).toMatchObject({
      hp: 96,
      state: "guardHit",
      vy: 0,
      guardHitRemaining: 8,
      guardKnockbackRemaining: 5,
    });

    advance(simulation, 5, 9);
    expect(simulation.snapshot.fighters[1].x).toBe(hitX + 15);
    expect(simulation.snapshot.fighters[1].vx).toBe(0);
    expect(simulation.snapshot.fighters[1].guardKnockbackRemaining).toBe(0);
  });

  it("blocks movement, jump, and attack while defend is held", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    const startX = simulation.snapshot.fighters[1].x;
    simulation.step(input(0, {}, {
      left: true,
      defend: true,
      jumpPressed: true,
      attackPressed: true,
    }));
    expect(simulation.snapshot.fighters[1]).toMatchObject({
      x: startX,
      y: DEFAULT_BATTLE_CONFIG.groundY,
      state: "attack",
    });

    const held = new BattleSimulation(closeRangeConfig());
    held.step(input(0, {}, { defend: true }));
    held.step(input(1, {}, {
      left: true,
      defend: true,
      jumpPressed: true,
      attackPressed: true,
    }));
    expect(held.snapshot.fighters[1]).toMatchObject({
      x: startX,
      y: DEFAULT_BATTLE_CONFIG.groundY,
      state: "defend",
      attackInstance: null,
    });
  });

  it("cannot enter guard in the air and exits guard when released", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, {}, { jumpPressed: true }));
    simulation.step(input(1, {}, { defend: true }));
    expect(simulation.snapshot.fighters[1].state).toBe("jump");

    simulation.reset();
    simulation.step(input(0, {}, { defend: true }));
    expect(simulation.snapshot.fighters[1].state).toBe("defend");
    simulation.step(input(1));
    expect(simulation.snapshot.fighters[1].state).toBe("idle");
  });

  it("can re-enter held guard after the sourced guard-hit recovery point", () => {
    const simulation = new BattleSimulation(closeRangeConfig());
    simulation.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 8; frame += 1) {
      simulation.step(input(frame, {}, { defend: true }));
    }
    expect(simulation.snapshot.fighters[1].state).toBe("guardHit");
    simulation.step(input(9, {}, { defend: true }));
    expect(simulation.snapshot.fighters[1].state).toBe("defend");
  });

  it("allows chip damage to KO and keeps guard knockback inside the stage", () => {
    const simulation = new BattleSimulation({
      ...closeRangeConfig({ damage: 1000 }),
      player1StartX: 535,
      player2StartX: 570,
    });
    simulation.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      simulation.step(input(frame, {}, { defend: true }));
    }
    const target = simulation.snapshot.fighters[1];
    expect(target.hp).toBe(0);
    expect(target.state).toBe("ko");
    expect(simulation.getHurtbox("player2").x + simulation.getHurtbox("player2").width)
      .toBeLessThanOrEqual(simulation.config.width);
  });

  it("settles attack versus guard symmetrically for either player order", () => {
    const player1Attacks = new BattleSimulation(closeRangeConfig());
    player1Attacks.step(input(0, { attackPressed: true }, { defend: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      player1Attacks.step(input(frame, {}, { defend: true }));
    }

    const player2Attacks = new BattleSimulation(closeRangeConfig());
    player2Attacks.step(input(0, { defend: true }, { attackPressed: true }));
    for (let frame = 1; frame <= 4; frame += 1) {
      player2Attacks.step(input(frame, { defend: true }));
    }

    expect(player1Attacks.snapshot.fighters.map(({ hp, state }) => ({ hp, state }))).toEqual([
      { hp: 100, state: "attack" },
      { hp: 96, state: "guardHit" },
    ]);
    expect(player2Attacks.snapshot.fighters.map(({ hp, state }) => ({ hp, state }))).toEqual([
      { hp: 96, state: "guardHit" },
      { hp: 100, state: "attack" },
    ]);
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
      }, { defend: frame >= 4 && frame < 10 });
      first.step(frameInput);
      second.step(frameInput);
    }
    expect(first.snapshot).toEqual(second.snapshot);
  });

  it("keeps the verified hitstun duration explicitly confirmed", () => {
    expect(DEFAULT_BATTLE_CONFIG.fighter.attacks.every(
      (attack) => attack.provenance.hitstun === "confirmed",
    )).toBe(true);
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
