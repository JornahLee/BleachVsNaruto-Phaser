import type { BattleSnapshot, FighterState, Facing } from "../game/types";

export type FighterDigest = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  state: FighterState;
  actionFrame: number;
  facing: Facing;
  attackInstance: number | null;
  attackStage: 1 | 2 | 3 | null;
  airAttackUsed: boolean;
  hitstunRemaining: number;
  guardHitRemaining: number;
  guardKnockbackRemaining: number;
};

export type BattleDigest = {
  frame: number;
  fighters: readonly [FighterDigest, FighterDigest];
};

export type DigestDifference = {
  frame: number;
  expected: BattleDigest | undefined;
  actual: BattleDigest | undefined;
};

export const createBattleDigest = (snapshot: BattleSnapshot): BattleDigest => ({
  frame: snapshot.frame,
  fighters: snapshot.fighters.map(
    ({
      x,
      y,
      vx,
      vy,
      hp,
      state,
      actionFrame,
      facing,
      attackInstance,
      attackStage,
      airAttackUsed,
      hitstunRemaining,
      guardHitRemaining,
      guardKnockbackRemaining,
    }) => ({
      x,
      y,
      vx,
      vy,
      hp,
      state,
      actionFrame,
      facing,
      attackInstance,
      attackStage,
      airAttackUsed,
      hitstunRemaining,
      guardHitRemaining,
      guardKnockbackRemaining,
    }),
  ) as [FighterDigest, FighterDigest],
});

export const findFirstDigestDifference = (
  expected: readonly BattleDigest[],
  actual: readonly BattleDigest[],
): DigestDifference | null => {
  const length = Math.max(expected.length, actual.length);
  for (let index = 0; index < length; index += 1) {
    if (JSON.stringify(expected[index]) !== JSON.stringify(actual[index])) {
      return {
        frame: expected[index]?.frame ?? actual[index]?.frame ?? index,
        expected: expected[index],
        actual: actual[index],
      };
    }
  }
  return null;
};
