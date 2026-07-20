import type { BattleConfig } from "./types";

export const DEFAULT_BATTLE_CONFIG: BattleConfig = {
  width: 600,
  groundY: 350,
  player1StartX: 180,
  player2StartX: 420,
  fighter: {
    maxHp: 100,
    moveSpeed: 5,
    jumpSpeed: 12,
    gravity: 1,
    hurtbox: {
      x: -13.75,
      y: -52.29,
      width: 28.61,
      height: 52.29,
    },
    attack: {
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
      // k1tm=300 is confirmed, but its old-engine unit is not. This duration
      // is deliberately provisional until stage 4B traces its consumer.
      hitstunFrames: 10,
      knockbackX: 3,
      knockbackY: 0,
      provenance: {
        hitstun: "provisional",
      },
    },
  },
};
