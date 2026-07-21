import { describe, expect, it } from "vitest";

import { BattleSimulation, SIMULATION_HZ } from "../game/BattleSimulation";
import type { FrameInput, PlayerInput } from "../game/types";
import { ReplayInputSource } from "../input/ReplayInputSource";
import { FixedStepDriver } from "../rendering/FixedStepDriver";
import {
  createBattleDigest,
  findFirstDigestDifference,
  type BattleDigest,
} from "./BattleDigest";
import { ReplayRecorder, type ReplayRecording } from "./ReplayRecorder";

const released = (): PlayerInput => ({
  left: false,
  right: false,
  defend: false,
  attack: false,
  dash: false,
  jumpPressed: false,
  attackPressed: false,
});

const createBaselineRecording = (): ReplayRecording => {
  const recorder = new ReplayRecorder();
  for (let frame = 0; frame < 120; frame += 1) {
    const player1 = released();
    const player2 = released();
    player1.right = frame < 35;
    player1.jumpPressed = frame === 8;
    player1.attack = frame === 10 ||
      (frame >= 38 && frame <= 56) || frame === 92;
    player1.attackPressed = frame === 38 || frame === 92;
    player2.left = frame >= 10 && frame < 28;
    player2.defend = frame >= 34 && frame < 65;
    player2.attackPressed = frame === 76;
    player2.attack = frame >= 76 && frame <= 94;
    player2.dash = frame >= 100;
    recorder.record({ frame, player1, player2 });
  }
  return recorder.finish();
};

const replay = (recording: ReplayRecording): BattleDigest[] => {
  const simulation = new BattleSimulation();
  const input = new ReplayInputSource(recording);
  const digests: BattleDigest[] = [];
  while (input.hasNext) {
    digests.push(createBattleDigest(simulation.step(input.read())));
  }
  return digests;
};

const replayAtRenderRate = (recording: ReplayRecording, fps: number): BattleDigest[] => {
  const simulation = new BattleSimulation();
  const input = new ReplayInputSource(recording);
  const digests: BattleDigest[] = [];
  const driver = new FixedStepDriver(1000 / SIMULATION_HZ, () => {
    if (input.hasNext) digests.push(createBattleDigest(simulation.step(input.read())));
  });
  while (input.hasNext) driver.update(1000 / fps);
  return digests;
};

describe("battle replay", () => {
  it("records defensive copies and rejects gaps", () => {
    const recorder = new ReplayRecorder();
    const input: FrameInput = { frame: 0, player1: released(), player2: released() };
    recorder.record(input);
    input.player1.left = true;

    expect(recorder.finish().frames[0]?.player1.left).toBe(false);
    expect(() =>
      recorder.record({ frame: 2, player1: released(), player2: released() }),
    ).toThrow("Expected replay frame 1");
  });

  it("records and replays held defense, attack, and dash input in format v4", () => {
    const recorder = new ReplayRecorder();
    const input = released();
    input.defend = true;
    input.attack = true;
    input.dash = true;
    recorder.record({ frame: 0, player1: released(), player2: input });

    const recording = recorder.finish();
    expect(recording.formatVersion).toBe(4);
    expect(new ReplayInputSource(recording).read().player2.defend).toBe(true);
    expect(new ReplayInputSource(recording).read().player2.attack).toBe(true);
    expect(new ReplayInputSource(recording).read().player2.dash).toBe(true);
  });

  it("replays the baseline identically twice and after reset", () => {
    const recording = createBaselineRecording();
    const expected = replay(recording);
    expect(replay(recording)).toEqual(expected);

    const simulation = new BattleSimulation();
    const source = new ReplayInputSource(recording);
    while (source.hasNext) simulation.step(source.read());
    const firstFinal = createBattleDigest(simulation.snapshot);
    simulation.reset();
    source.reset();
    while (source.hasNext) simulation.step(source.read());
    expect(createBattleDigest(simulation.snapshot)).toEqual(firstFinal);
  });

  it("includes a complete three-stage combo in the baseline", () => {
    const digests = replay(createBaselineRecording());
    expect(digests.some((digest) => digest.fighters[0].attackStage === 2)).toBe(true);
    expect(digests.some((digest) => digest.fighters[0].attackStage === 3)).toBe(true);
  });

  it("includes an air attack and its once-per-airtime flag in the baseline", () => {
    const digests = replay(createBaselineRecording());
    expect(digests.some((digest) => digest.fighters[0].state === "airAttack")).toBe(true);
    expect(digests.some((digest) => digest.fighters[0].airAttackUsed)).toBe(true);
  });

  it("includes a shunpo in the baseline", () => {
    const digests = replay(createBaselineRecording());
    expect(digests.some((digest) => digest.fighters[1].state === "shunpo")).toBe(true);
  });

  it.each([30, 60, 144])(
    "produces the same per-frame digests at %i FPS",
    (fps) => {
      const recording = createBaselineRecording();
      expect(replayAtRenderRate(recording, fps)).toEqual(replay(recording));
    },
  );

  it("reports the first divergent simulation frame", () => {
    const expected = replay(createBaselineRecording());
    const actual = expected.map((digest) => ({
      ...digest,
      fighters: digest.fighters.map((fighter) => ({ ...fighter })) as [
        BattleDigest["fighters"][0],
        BattleDigest["fighters"][1],
      ],
    }));
    actual[51]!.fighters[0].hp -= 1;

    expect(findFirstDigestDifference(expected, actual)?.frame).toBe(51);
  });
});
