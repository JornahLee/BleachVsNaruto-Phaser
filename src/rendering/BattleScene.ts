import Phaser from "phaser";

import { ICHIGO_ACTIONS, ICHIGO_FRAME_TEXTURE_KEY } from "../data/ichigo";
import { BattleDebugView } from "../debug/BattleDebugView";
import { BattleSimulation, SIMULATION_HZ } from "../game/BattleSimulation";
import { KeyboardInputSource } from "../input/KeyboardInputSource";
import { ReplayRecorder } from "../replay/ReplayRecorder";
import { FighterView } from "./FighterView";
import { FixedStepDriver } from "./FixedStepDriver";

export class BattleScene extends Phaser.Scene {
  private simulation!: BattleSimulation;
  private inputSource!: KeyboardInputSource;
  private driver!: FixedStepDriver;
  private recorder!: ReplayRecorder;
  private fighterViews!: readonly [FighterView, FighterView];
  private healthBars!: readonly [Phaser.GameObjects.Rectangle, Phaser.GameObjects.Rectangle];
  private debugView!: BattleDebugView;
  private koText!: Phaser.GameObjects.Text;
  private debugVisible = false;

  constructor() {
    super("battle");
  }

  preload(): void {
    for (const action of Object.values(ICHIGO_ACTIONS)) {
      for (const url of action.frameUrls) {
        this.load.image(ICHIGO_FRAME_TEXTURE_KEY(url), url);
      }
    }
  }

  create(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error("Keyboard input is unavailable");

    this.simulation = new BattleSimulation();
    this.inputSource = new KeyboardInputSource(keyboard);
    this.recorder = new ReplayRecorder();
    this.driver = new FixedStepDriver(1000 / SIMULATION_HZ, () => this.stepSimulation());

    this.add.rectangle(300, 350, 600, 2, 0x64748b);
    this.add.text(12, 10, "P1  A/D · W/S · J · L", { color: "#60a5fa", fontSize: "13px" });
    this.add
      .text(588, 10, "P2  ←/→ · ↑/↓ · Num1 · Num3", { color: "#fb923c", fontSize: "13px" })
      .setOrigin(1, 0);
    this.add.text(300, 10, "R 重开 · F1 调试", { color: "#cbd5e1", fontSize: "12px" }).setOrigin(0.5, 0);

    this.add.rectangle(110, 51, 200, 14, 0x334155);
    this.add.rectangle(490, 51, 200, 14, 0x334155);
    this.healthBars = [
      this.add.rectangle(10, 51, 200, 10, 0x3b82f6).setOrigin(0, 0.5),
      this.add.rectangle(590, 51, 200, 10, 0xf97316).setOrigin(1, 0.5),
    ];
    this.fighterViews = [new FighterView(this), new FighterView(this)];
    this.debugView = new BattleDebugView(this);
    this.koText = this.add
      .text(300, 175, "KO", {
        color: "#f8fafc",
        fontFamily: "sans-serif",
        fontSize: "64px",
        fontStyle: "bold",
        stroke: "#0f172a",
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setVisible(false);

    keyboard.on("keydown-R", this.resetBattle, this);
    keyboard.on("keydown-F1", this.toggleDebug, this);
    this.game.events.on(Phaser.Core.Events.BLUR, this.handleBlur, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
    this.renderBattle();
  }

  update(_time: number, delta: number): void {
    this.driver.update(delta);
    this.renderBattle();
  }

  private stepSimulation(): void {
    const [player1, player2] = this.inputSource.read();
    const input = {
      frame: this.simulation.snapshot.frame + 1,
      player1,
      player2,
    };
    this.recorder.record(input);
    this.simulation.step(input);
  }

  private renderBattle(): void {
    const snapshot = this.simulation.snapshot;
    snapshot.fighters.forEach((fighter, index) => {
      this.fighterViews[index].render(
        fighter,
        snapshot.frame,
        this.debugVisible,
      );
      this.healthBars[index].displayWidth =
        200 * (fighter.hp / this.simulation.config.fighter.maxHp);
    });
    this.koText.setVisible(snapshot.fighters.some((fighter) => fighter.state === "ko"));
    this.debugView.render(this.simulation, this.debugVisible);
  }

  private resetBattle(): void {
    this.simulation.reset();
    this.recorder.reset();
    this.inputSource.clear();
    this.driver.reset();
    this.renderBattle();
  }

  private toggleDebug(event: KeyboardEvent): void {
    event.preventDefault();
    this.debugVisible = !this.debugVisible;
    this.renderBattle();
  }

  private handleBlur(): void {
    this.inputSource.clear();
  }

  private cleanup(): void {
    this.game.events.off(Phaser.Core.Events.BLUR, this.handleBlur, this);
  }
}
