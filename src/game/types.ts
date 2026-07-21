export type FighterId = "player1" | "player2";
export type Facing = -1 | 1;
export type FighterState =
  | "idle"
  | "walk"
  | "jump"
  | "attack"
  | "defend"
  | "guardHit"
  | "hitstun"
  | "ko";

export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type PlayerInput = {
  left: boolean;
  right: boolean;
  defend: boolean;
  jumpPressed: boolean;
  attackPressed: boolean;
};

export type FrameInput = {
  frame: number;
  player1: PlayerInput;
  player2: PlayerInput;
};

export type AttackConfig = {
  totalFrames: number;
  activeFrames: readonly [start: number, end: number];
  hitbox: Rect;
  damage: number;
  hitstunFrames: number;
  knockbackX: number;
  knockbackY: number;
  guardStrength: number;
  provenance: {
    hitstun: "confirmed" | "provisional";
  };
};

export type GuardConfig = {
  strengthThreshold: number;
  chipDamageRatio: number;
  hitFrames: number;
  reenterFrame: number;
  knockbackFrames: number;
  hurtbox: Rect;
};

export type FighterConfig = {
  maxHp: number;
  moveSpeed: number;
  jumpSpeed: number;
  gravity: number;
  hurtbox: Rect;
  attack: AttackConfig;
  guard: GuardConfig;
};

export type BattleConfig = {
  width: number;
  groundY: number;
  player1StartX: number;
  player2StartX: number;
  fighter: FighterConfig;
};

export type FighterSnapshot = {
  id: FighterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  state: FighterState;
  actionFrame: number;
  facing: Facing;
  attackInstance: number | null;
  hitstunRemaining: number;
  guardHitRemaining: number;
  guardKnockbackRemaining: number;
};

export type BattleSnapshot = {
  frame: number;
  fighters: readonly [FighterSnapshot, FighterSnapshot];
};
