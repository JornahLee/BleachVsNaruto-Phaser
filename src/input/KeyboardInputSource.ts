import Phaser from "phaser";

import type { PlayerInput } from "../game/types";

type ControlKeys = {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  defend: Phaser.Input.Keyboard.Key;
  jump: Phaser.Input.Keyboard.Key;
  attack: Phaser.Input.Keyboard.Key;
  dash: Phaser.Input.Keyboard.Key;
};

const releasedInput = (): PlayerInput => ({
  left: false,
  right: false,
  defend: false,
  attack: false,
  dash: false,
  jumpPressed: false,
  attackPressed: false,
});

export class KeyboardInputSource {
  private readonly player1: ControlKeys;
  private readonly player2: ControlKeys;
  private jumpHeld = [false, false];
  private attackHeld = [false, false];

  constructor(keyboard: Phaser.Input.Keyboard.KeyboardPlugin) {
    this.player1 = {
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      defend: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      jump: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      attack: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      dash: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L),
    };
    this.player2 = {
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      defend: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
      jump: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
      attack: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NUMPAD_ONE),
      dash: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NUMPAD_THREE),
    };
  }

  read(): readonly [PlayerInput, PlayerInput] {
    return [this.readPlayer(this.player1, 0), this.readPlayer(this.player2, 1)];
  }

  clear(): void {
    this.jumpHeld = [false, false];
    this.attackHeld = [false, false];
    for (const key of [...Object.values(this.player1), ...Object.values(this.player2)]) {
      key.reset();
    }
  }

  private readPlayer(keys: ControlKeys, index: 0 | 1): PlayerInput {
    const input = releasedInput();
    input.left = keys.left.isDown;
    input.right = keys.right.isDown;
    input.defend = keys.defend.isDown;
    input.attack = keys.attack.isDown;
    input.dash = keys.dash.isDown && !keys.jump.isDown && !keys.defend.isDown;
    input.jumpPressed = keys.jump.isDown && !this.jumpHeld[index];
    input.attackPressed = keys.attack.isDown && !this.attackHeld[index];
    this.jumpHeld[index] = keys.jump.isDown;
    this.attackHeld[index] = keys.attack.isDown;
    return input;
  }
}
