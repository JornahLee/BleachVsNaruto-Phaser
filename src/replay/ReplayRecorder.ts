import type { FrameInput, PlayerInput } from "../game/types";

export const REPLAY_FORMAT_VERSION = 1;
export const DEFAULT_CONFIG_VERSION = "ichigo-mvp-provisional-v1";

export type ReplayRecording = {
  formatVersion: typeof REPLAY_FORMAT_VERSION;
  configVersion: string;
  frames: readonly FrameInput[];
};

const clonePlayerInput = (input: PlayerInput): PlayerInput => ({ ...input });

const cloneFrameInput = (input: FrameInput): FrameInput => ({
  frame: input.frame,
  player1: clonePlayerInput(input.player1),
  player2: clonePlayerInput(input.player2),
});

export class ReplayRecorder {
  private readonly frames: FrameInput[] = [];

  constructor(private readonly configVersion = DEFAULT_CONFIG_VERSION) {}

  record(input: FrameInput): void {
    const expectedFrame = this.frames.length;
    if (input.frame !== expectedFrame) {
      throw new Error(`Expected replay frame ${expectedFrame}, received ${input.frame}`);
    }
    this.frames.push(cloneFrameInput(input));
  }

  finish(): ReplayRecording {
    return {
      formatVersion: REPLAY_FORMAT_VERSION,
      configVersion: this.configVersion,
      frames: this.frames.map(cloneFrameInput),
    };
  }

  reset(): void {
    this.frames.length = 0;
  }
}
