export type FighterId = "player1" | "player2";
export type Facing = -1 | 1;
export type FighterState =
  | "idle"
  | "walk"
  | "jump"
  | "airAttack"
  | "shunpo"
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
  attack: boolean;
  dash: boolean;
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
  chainFrame: number | null;
  movementFrame: number;
  movementX: number;
  provenance: {
    hitstun: "confirmed" | "provisional";
    hitbox: "confirmed" | "provisional";
    movement: "confirmed" | "provisional";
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

export type ShunpoConfig = {
  totalFrames: number;
  movementFrames: readonly [start: number, end: number];
  movementX: number;
  provenance: "confirmed" | "provisional";
};

export type FighterConfig = {
  maxHp: number;
  moveSpeed: number;
  jumpSpeed: number;
  gravity: number;
  hurtbox: Rect;
  attacks: readonly [AttackConfig, AttackConfig, AttackConfig];
  airAttack: AttackConfig;
  shunpo: ShunpoConfig;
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
  attackStage: 1 | 2 | 3 | null;
  airAttackUsed: boolean;
  hitstunRemaining: number;
  guardHitRemaining: number;
  guardKnockbackRemaining: number;
};

export type BattleSnapshot = {
  frame: number;
  fighters: readonly [FighterSnapshot, FighterSnapshot];
};
