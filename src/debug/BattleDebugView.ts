import Phaser from "phaser";

import type { BattleSimulation } from "../game/BattleSimulation";
import type { Rect } from "../game/types";

export class BattleDebugView {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(10);
    this.text = scene.add
      .text(8, 72, "", {
        color: "#e2e8f0",
        fontFamily: "monospace",
        fontSize: "11px",
        backgroundColor: "#0f172acc",
        padding: { x: 5, y: 4 },
      })
      .setDepth(10);
  }

  render(simulation: BattleSimulation, visible: boolean): void {
    this.graphics.clear().setVisible(visible);
    this.text.setVisible(visible);
    if (!visible) return;

    const snapshot = simulation.snapshot;
    this.text.setText([
      `frame ${snapshot.frame}`,
      ...snapshot.fighters.map(
        (fighter) => {
          const attack = fighter.attackStage === null
            ? null
            : simulation.config.fighter.attacks[fighter.attackStage - 1];
          const chain = attack?.chainFrame ?? null;
          const [moveStart, moveEnd] = simulation.config.fighter.shunpo.movementFrames;
          const shunpoMoveRemaining = fighter.state === "shunpo"
            ? Math.max(0, moveEnd - Math.max(fighter.actionFrame, moveStart))
            : 0;
          return `${fighter.id} ${fighter.state} action=${fighter.actionFrame} face=${fighter.facing}` +
            ` combo=${fighter.attackStage ?? "-"} chain=${chain ?? "-"}` +
            ` open=${chain === fighter.actionFrame ? "yes" : "no"}` +
            ` airUsed=${fighter.airAttackUsed ? "yes" : "no"}` +
            ` shunpoMove=${shunpoMoveRemaining}`;
        },
      ),
      ...snapshot.fighters.map(
        (fighter) =>
          `  pos=(${fighter.x.toFixed(1)},${fighter.y.toFixed(1)}) vel=(${fighter.vx.toFixed(1)},${fighter.vy.toFixed(1)}) hp=${fighter.hp}`,
      ),
      ...snapshot.fighters.map(
        (fighter) =>
          `  guard hit=${fighter.guardHitRemaining} push=${fighter.guardKnockbackRemaining}`,
      ),
    ]);

    for (const fighter of snapshot.fighters) {
      this.strokeRect(simulation.getHurtbox(fighter.id), 0x22d3ee);
      const hitbox = simulation.getHitbox(fighter.id);
      if (hitbox) this.strokeRect(hitbox, 0xfb7185);
    }
  }

  private strokeRect(rect: Rect, color: number): void {
    this.graphics.lineStyle(1, color, 1).strokeRect(rect.x, rect.y, rect.width, rect.height);
  }
}
