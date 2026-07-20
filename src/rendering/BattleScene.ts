import Phaser from "phaser";

export class BattleScene extends Phaser.Scene {
  constructor() {
    super("battle");
  }

  create(): void {
    this.add
      .text(300, 180, "MVP 战斗场景", {
        color: "#f8fafc",
        fontFamily: "sans-serif",
        fontSize: "24px",
      })
      .setOrigin(0.5);

    this.add
      .text(300, 215, "600 × 400 · 阶段 0", {
        color: "#94a3b8",
        fontFamily: "sans-serif",
        fontSize: "14px",
      })
      .setOrigin(0.5);
  }
}
