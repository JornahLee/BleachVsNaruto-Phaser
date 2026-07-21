import Phaser from "phaser";

import {
  ICHIGO_ACTIONS,
  ICHIGO_FRAME_TEXTURE_KEY,
} from "../data/ichigo";
import type { FighterSnapshot, FighterState } from "../game/types";
import {
  getIchigoPresentation,
  ICHIGO_TEXTURE_ORIGIN,
} from "./IchigoPresentation";

export class FighterView {
  private readonly sprite: Phaser.GameObjects.Image;
  private readonly origin: Phaser.GameObjects.Arc;
  private previousState: FighterState | null = null;
  private stateStartedAt = -1;

  constructor(scene: Phaser.Scene) {
    const initialUrl = ICHIGO_ACTIONS.idle.frameUrls[0];
    this.sprite = scene.add
      .image(0, 0, ICHIGO_FRAME_TEXTURE_KEY(initialUrl))
      .setOrigin(ICHIGO_TEXTURE_ORIGIN.x, ICHIGO_TEXTURE_ORIGIN.y);
    this.origin = scene.add.circle(0, 0, 3, 0xffffff).setVisible(false);
  }

  render(fighter: FighterSnapshot, battleFrame: number, debug: boolean): void {
    if (
      fighter.state !== this.previousState ||
      battleFrame < this.stateStartedAt
    ) {
      this.previousState = fighter.state;
      this.stateStartedAt = battleFrame;
    }

    const elapsedFrames = Math.max(0, battleFrame - this.stateStartedAt);
    const presentation = getIchigoPresentation(
      fighter.state,
      fighter.facing,
      elapsedFrames,
      fighter.actionFrame,
      fighter.attackStage,
    );

    this.sprite
      .setTexture(ICHIGO_FRAME_TEXTURE_KEY(presentation.frameUrl))
      .setOrigin(presentation.originX, presentation.originY)
      .setPosition(fighter.x, fighter.y)
      .setFlipX(presentation.flipX)
      .setAlpha(fighter.state === "hitstun" ? 0.55 : 1);
    this.origin.setPosition(fighter.x, fighter.y).setVisible(debug);
  }
}
