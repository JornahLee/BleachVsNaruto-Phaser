import Phaser from "phaser";

import type { FighterSnapshot, Rect } from "../game/types";

export class FighterView {
  private readonly body: Phaser.GameObjects.Rectangle;
  private readonly origin: Phaser.GameObjects.Arc;

  constructor(scene: Phaser.Scene, color: number) {
    this.body = scene.add.rectangle(0, 0, 28, 52, color).setOrigin(0.5, 1);
    this.origin = scene.add.circle(0, 0, 3, 0xffffff).setVisible(false);
  }

  render(fighter: FighterSnapshot, hurtbox: Rect, debug: boolean): void {
    this.body
      .setPosition(fighter.x, fighter.y)
      .setSize(hurtbox.width, hurtbox.height)
      .setAlpha(fighter.state === "hitstun" ? 0.55 : 1);
    this.origin.setPosition(fighter.x, fighter.y).setVisible(debug);
  }
}
