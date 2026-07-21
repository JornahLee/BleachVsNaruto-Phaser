import { DEFAULT_BATTLE_CONFIG } from "./battleConfig";
import type {
  BattleConfig,
  BattleSnapshot,
  AttackConfig,
  Facing,
  FighterId,
  FighterSnapshot,
  FrameInput,
  PlayerInput,
  Rect,
} from "./types";

export const SIMULATION_HZ = 30;

type HitEvent = {
  attacker: FighterSnapshot;
  target: FighterSnapshot;
  attackInstance: number;
  attack: AttackConfig;
};

const cloneFighter = (fighter: FighterSnapshot): FighterSnapshot => ({ ...fighter });

export class BattleSimulation {
  readonly simulationHz = SIMULATION_HZ;
  readonly config: BattleConfig;

  private currentFrame = -1;
  private nextAttackInstance = 1;
  private fighters: [FighterSnapshot, FighterSnapshot];
  private readonly landedHits = new Set<string>();
  constructor(config: BattleConfig = DEFAULT_BATTLE_CONFIG) {
    this.config = config;
    this.fighters = this.createInitialFighters();
  }

  get snapshot(): BattleSnapshot {
    return {
      frame: this.currentFrame,
      fighters: [cloneFighter(this.fighters[0]), cloneFighter(this.fighters[1])],
    };
  }

  step(input: FrameInput): BattleSnapshot {
    if (input.frame !== this.currentFrame + 1) {
      throw new Error(`Expected frame ${this.currentFrame + 1}, received ${input.frame}`);
    }

    this.currentFrame = input.frame;
    this.processFighterInput(this.fighters[0], input.player1);
    this.processFighterInput(this.fighters[1], input.player2);

    for (const fighter of this.fighters) {
      this.applyMovement(fighter);
    }

    this.updateFacing();
    const hits = this.collectHits();
    this.settleHits(hits);
    this.finishTimedStates();

    return this.snapshot;
  }

  reset(): BattleSnapshot {
    this.currentFrame = -1;
    this.nextAttackInstance = 1;
    this.landedHits.clear();
    this.fighters = this.createInitialFighters();
    return this.snapshot;
  }

  getHurtbox(id: FighterId): Rect {
    const fighter = this.findFighter(id);
    const local = fighter.state === "defend" || fighter.state === "guardHit"
      ? this.config.fighter.guard.hurtbox
      : this.config.fighter.hurtbox;
    return this.toWorldRect(fighter, local);
  }

  getHitbox(id: FighterId): Rect | null {
    const fighter = this.findFighter(id);
    const attack = this.getAttack(fighter);
    return this.isAttackActive(fighter)
      ? this.toWorldRect(fighter, attack!.hitbox)
      : null;
  }

  private createInitialFighters(): [FighterSnapshot, FighterSnapshot] {
    const player1Facing: Facing =
      this.config.player1StartX <= this.config.player2StartX ? 1 : -1;
    return [
      this.createFighter("player1", this.config.player1StartX, player1Facing),
      this.createFighter("player2", this.config.player2StartX, player1Facing === 1 ? -1 : 1),
    ];
  }

  private createFighter(id: FighterId, x: number, facing: Facing): FighterSnapshot {
    return {
      id,
      x,
      y: this.config.groundY,
      vx: 0,
      vy: 0,
      hp: this.config.fighter.maxHp,
      state: "idle",
      actionFrame: 0,
      facing,
      attackInstance: null,
      attackStage: null,
      airAttackUsed: false,
      hitstunRemaining: 0,
      guardHitRemaining: 0,
      guardKnockbackRemaining: 0,
    };
  }

  private processFighterInput(fighter: FighterSnapshot, input: PlayerInput): void {
    if (fighter.state === "ko" || fighter.state === "hitstun") {
      return;
    }

    if (fighter.state === "guardHit") {
      const elapsed = this.config.fighter.guard.hitFrames - fighter.guardHitRemaining;
      if (input.defend && elapsed >= this.config.fighter.guard.reenterFrame) {
        fighter.state = "defend";
        fighter.actionFrame = 0;
        fighter.guardHitRemaining = 0;
        fighter.guardKnockbackRemaining = 0;
        fighter.vx = 0;
      }
      return;
    }

    if (fighter.state === "attack") {
      const attack = this.getAttack(fighter)!;
      if (attack.chainFrame === fighter.actionFrame && input.attack && fighter.attackStage! < 3) {
        fighter.attackStage = (fighter.attackStage! + 1) as 2 | 3;
        fighter.actionFrame = 0;
        fighter.vx = 0;
        fighter.attackInstance = this.nextAttackInstance++;
        return;
      }
      fighter.actionFrame += 1;
      return;
    }

    if (fighter.state === "airAttack") {
      const direction = Number(input.right) - Number(input.left);
      fighter.vx = direction * this.config.fighter.moveSpeed;
      fighter.actionFrame += 1;
      return;
    }

    if (fighter.state === "shunpo") {
      fighter.actionFrame += 1;
      return;
    }

    if (fighter.state === "defend") {
      fighter.vx = 0;
      if (input.defend) {
        fighter.actionFrame += 1;
        return;
      }
      fighter.state = "idle";
      fighter.actionFrame = 0;
    }

    if (fighter.y === this.config.groundY && input.attackPressed) {
      fighter.state = "attack";
      fighter.actionFrame = 0;
      fighter.vx = 0;
      fighter.attackInstance = this.nextAttackInstance++;
      fighter.attackStage = 1;
      return;
    }

    const direction = Number(input.right) - Number(input.left);
    fighter.vx = direction * this.config.fighter.moveSpeed;

    if (input.dash) {
      fighter.state = "shunpo";
      fighter.actionFrame = 0;
      fighter.vx = 0;
      return;
    }

    if (
      fighter.y < this.config.groundY &&
      input.attack &&
      !fighter.airAttackUsed
    ) {
      fighter.state = "airAttack";
      fighter.actionFrame = 0;
      fighter.attackInstance = this.nextAttackInstance++;
      fighter.attackStage = null;
      fighter.airAttackUsed = true;
      return;
    }

    if (fighter.y === this.config.groundY && input.defend) {
      fighter.state = "defend";
      fighter.actionFrame = 0;
      fighter.vx = 0;
      return;
    }

    if (fighter.y === this.config.groundY && input.jumpPressed) {
      fighter.vy = -this.config.fighter.jumpSpeed;
      fighter.state = "jump";
      fighter.actionFrame = 0;
      return;
    }

    if (fighter.y < this.config.groundY) {
      fighter.state = "jump";
    } else {
      fighter.state = direction === 0 ? "idle" : "walk";
    }
    fighter.actionFrame = 0;
  }

  private applyMovement(fighter: FighterSnapshot): void {
    if (fighter.state === "ko") {
      fighter.vx = 0;
      fighter.vy = 0;
      return;
    }

    if (fighter.y < this.config.groundY || fighter.vy < 0) {
      fighter.vy += this.config.fighter.gravity;
    }

    const attack = this.getAttack(fighter);
    if (attack !== null && fighter.actionFrame === attack.movementFrame) {
      fighter.x += fighter.facing * attack.movementX;
    }

    const [shunpoStart, shunpoEnd] = this.config.fighter.shunpo.movementFrames;
    if (
      fighter.state === "shunpo" &&
      fighter.actionFrame >= shunpoStart &&
      fighter.actionFrame < shunpoEnd
    ) {
      fighter.x += fighter.facing * this.config.fighter.shunpo.movementX;
    }

    fighter.x += fighter.vx;
    fighter.y += fighter.vy;

    if (fighter.state === "guardHit" && fighter.guardKnockbackRemaining > 0) {
      fighter.guardKnockbackRemaining -= 1;
      if (fighter.guardKnockbackRemaining === 0) {
        fighter.vx = 0;
      }
    }

    const hurtbox = fighter.state === "defend" || fighter.state === "guardHit"
      ? this.config.fighter.guard.hurtbox
      : this.config.fighter.hurtbox;
    const leftExtent = fighter.facing === 1 ? hurtbox.x : -hurtbox.x - hurtbox.width;
    const rightExtent = leftExtent + hurtbox.width;
    fighter.x = Math.max(-leftExtent, Math.min(this.config.width - rightExtent, fighter.x));

    if (fighter.y >= this.config.groundY) {
      fighter.y = this.config.groundY;
      fighter.vy = 0;
      fighter.airAttackUsed = false;
      if (fighter.state === "jump" || fighter.state === "airAttack") {
        fighter.state = fighter.vx === 0 ? "idle" : "walk";
        fighter.actionFrame = 0;
        fighter.attackInstance = null;
        fighter.attackStage = null;
      }
    }
  }

  private updateFacing(): void {
    const [player1, player2] = this.fighters;
    if (!this.locksFacing(player1.state)) {
      player1.facing = player1.x <= player2.x ? 1 : -1;
    }
    if (!this.locksFacing(player2.state)) {
      player2.facing = player2.x >= player1.x ? -1 : 1;
    }
  }

  private collectHits(): HitEvent[] {
    const candidates: Array<[FighterSnapshot, FighterSnapshot]> = [
      [this.fighters[0], this.fighters[1]],
      [this.fighters[1], this.fighters[0]],
    ];

    return candidates.flatMap(([attacker, target]) => {
      const hitbox = this.getHitbox(attacker.id);
      const attackInstance = attacker.attackInstance;
      if (
        hitbox === null ||
        attackInstance === null ||
        target.state === "ko" ||
        this.landedHits.has(`${attackInstance}:${target.id}`) ||
        !this.intersects(hitbox, this.getHurtbox(target.id))
      ) {
        return [];
      }
      return [{ attacker, target, attackInstance, attack: this.getAttack(attacker)! }];
    });
  }

  private settleHits(hits: readonly HitEvent[]): void {
    for (const hit of hits) {
      this.landedHits.add(`${hit.attackInstance}:${hit.target.id}`);
    }

    for (const hit of hits) {
      const attack = hit.attack;
      const guarded = hit.target.state === "defend" &&
        attack.guardStrength <= this.config.fighter.guard.strengthThreshold;
      const damage = guarded
        ? attack.damage * this.config.fighter.guard.chipDamageRatio
        : attack.damage;
      hit.target.hp = Math.max(0, hit.target.hp - damage);
      if (hit.target.hp === 0) {
        hit.target.state = "ko";
        hit.target.vx = 0;
        hit.target.vy = 0;
        hit.target.attackInstance = null;
        hit.target.attackStage = null;
        hit.target.guardHitRemaining = 0;
        hit.target.guardKnockbackRemaining = 0;
        continue;
      }

      if (guarded) {
        hit.target.state = "guardHit";
        hit.target.actionFrame = 0;
        hit.target.guardHitRemaining = this.config.fighter.guard.hitFrames;
        hit.target.guardKnockbackRemaining = this.config.fighter.guard.knockbackFrames;
        hit.target.vx = hit.attacker.facing * attack.knockbackX;
        hit.target.vy = 0;
        hit.target.attackInstance = null;
        hit.target.attackStage = null;
        continue;
      }

      hit.target.state = "hitstun";
      hit.target.actionFrame = 0;
      hit.target.hitstunRemaining = attack.hitstunFrames;
      hit.target.vx = hit.attacker.facing * attack.knockbackX;
      hit.target.vy = attack.knockbackY === 0 ? 0 : -attack.knockbackY;
      hit.target.attackInstance = null;
      hit.target.attackStage = null;
      hit.target.guardHitRemaining = 0;
      hit.target.guardKnockbackRemaining = 0;
    }
  }

  private finishTimedStates(): void {
    for (const fighter of this.fighters) {
      const attack = this.getAttack(fighter);
      if (attack !== null && fighter.actionFrame + 1 >= attack.totalFrames) {
        fighter.state = fighter.y < this.config.groundY ? "jump" : "idle";
        fighter.actionFrame = 0;
        fighter.attackInstance = null;
        fighter.attackStage = null;
      } else if (
        fighter.state === "shunpo" &&
        fighter.actionFrame + 1 >= this.config.fighter.shunpo.totalFrames
      ) {
        fighter.state = fighter.y < this.config.groundY ? "jump" : "idle";
        fighter.actionFrame = 0;
      } else if (fighter.state === "hitstun") {
        fighter.hitstunRemaining -= 1;
        fighter.actionFrame += 1;
        if (fighter.hitstunRemaining <= 0) {
          fighter.state = fighter.y < this.config.groundY ? "jump" : "idle";
          fighter.actionFrame = 0;
          fighter.vx = 0;
        }
      } else if (fighter.state === "guardHit") {
        fighter.guardHitRemaining -= 1;
        fighter.actionFrame += 1;
        if (fighter.guardHitRemaining <= 0) {
          fighter.state = "idle";
          fighter.actionFrame = 0;
          fighter.vx = 0;
        }
      }
    }
  }

  private isAttackActive(fighter: FighterSnapshot): boolean {
    const attack = this.getAttack(fighter);
    if (attack === null) return false;
    const [start, end] = attack.activeFrames;
    return (fighter.state === "attack" || fighter.state === "airAttack") &&
      fighter.actionFrame >= start && fighter.actionFrame < end;
  }

  private getAttack(fighter: FighterSnapshot) {
    if (fighter.state === "airAttack") return this.config.fighter.airAttack;
    return fighter.state === "attack" && fighter.attackStage !== null
      ? this.config.fighter.attacks[fighter.attackStage - 1]
      : null;
  }

  private toWorldRect(fighter: FighterSnapshot, local: Rect): Rect {
    return {
      x: fighter.x + (fighter.facing === 1 ? local.x : -local.x - local.width),
      y: fighter.y + local.y,
      width: local.width,
      height: local.height,
    };
  }

  private intersects(a: Rect, b: Rect): boolean {
    return (
      a.x < b.x + b.width &&
      a.x + a.width > b.x &&
      a.y < b.y + b.height &&
      a.y + a.height > b.y
    );
  }

  private locksFacing(state: FighterSnapshot["state"]): boolean {
    return state === "attack" || state === "airAttack" || state === "defend" ||
      state === "shunpo" || state === "guardHit" || state === "hitstun" || state === "ko";
  }

  private findFighter(id: FighterId): FighterSnapshot {
    return id === "player1" ? this.fighters[0] : this.fighters[1];
  }
}
