import type { BattleConfig } from "./types";

export const DEFAULT_BATTLE_CONFIG: BattleConfig = {
  width: 600,
  groundY: 350,
  player1StartX: 180,
  player2StartX: 420,
  fighter: {
    maxHp: 1000,
    moveSpeed: 5,
    jumpSpeed: 12,
    gravity: 1,
    hurtbox: {
      x: -13.75,
      y: -52.29,
      width: 28.61,
      height: 52.29,
    },
    attacks: [{
      totalFrames: 12,
      // Zero-based half-open interval: source action frames 5-6.
      activeFrames: [4, 6],
      hitbox: {
        x: 3.45,
        y: -55.9,
        width: 70.22,
        height: 78.58,
      },
      damage: 40,
      // The original hit detector converts k1tm=300 ms to 30 Hz frames.
      hitstunFrames: 9,
      knockbackX: 3,
      knockbackY: 0,
      guardStrength: 1,
      chainFrame: 8,
      movementFrame: 2,
      movementX: 3,
      provenance: {
        hitstun: "confirmed",
        hitbox: "confirmed",
        movement: "provisional",
      },
    }, {
      totalFrames: 18,
      activeFrames: [4, 6],
      hitbox: {
        x: 3.45,
        y: -55.9,
        width: 70.22,
        height: 78.58,
      },
      damage: 40,
      hitstunFrames: 12,
      knockbackX: 2,
      knockbackY: 0,
      guardStrength: 1,
      chainFrame: 8,
      movementFrame: 3,
      movementX: 1,
      provenance: {
        hitstun: "confirmed",
        hitbox: "provisional",
        movement: "provisional",
      },
    }, {
      totalFrames: 21,
      activeFrames: [7, 10],
      hitbox: {
        x: 3.45,
        y: -55.9,
        width: 70.22,
        height: 78.58,
      },
      damage: 80,
      hitstunFrames: 18,
      knockbackX: 10,
      knockbackY: 0,
      guardStrength: 6,
      chainFrame: null,
      movementFrame: 1,
      movementX: 8,
      provenance: {
        hitstun: "confirmed",
        hitbox: "provisional",
        movement: "provisional",
      },
    }],
    airAttack: {
      totalFrames: 11,
      // Zero-based half-open interval: source action frames 132-133.
      activeFrames: [5, 7],
      hitbox: {
        x: -0.85,
        y: -24.95,
        width: 65.02,
        height: 49.54,
      },
      damage: 100,
      // The original hit detector converts tk=500 ms to 30 Hz frames.
      hitstunFrames: 15,
      knockbackX: 5,
      knockbackY: 0,
      guardStrength: 6,
      chainFrame: null,
      movementFrame: -1,
      movementX: 0,
      provenance: {
        hitstun: "confirmed",
        hitbox: "confirmed",
        movement: "confirmed",
      },
    },
    shunpo: {
      totalFrames: 15,
      // Source frames 21-31 move by speed * 2.5. The Web move speed is provisional.
      movementFrames: [1, 12],
      movementX: 12.5,
      provenance: "provisional",
    },
    guard: {
      strengthThreshold: 10,
      chipDamageRatio: 0.1,
      // Source frames 605-613; holding defend may re-enter on source frame 610.
      hitFrames: 9,
      reenterFrame: 5,
      knockbackFrames: 5,
      hurtbox: {
        x: -3.25,
        y: -29.35,
        width: 30.59,
        height: 52.29,
      },
    },
  },
};
